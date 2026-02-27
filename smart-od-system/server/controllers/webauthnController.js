const { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } = require('@simplewebauthn/server');
const base64url = require('base64url');
const Student = require('../models/Student');
const BiometricLog = require('../models/BiometricLog');

// NOTE: In-memory challenge store. For production use Redis or DB.
const challengeStore = new Map();

const rpName = 'Smart OD System';
const rpID = process.env.RPID || 'localhost';
const origin = process.env.CLIENT_URL || 'http://localhost:3000';

exports.registrationOptions = async (req, res) => {
  try {
    const { studentId } = req.body;
    const student = await Student.findById(studentId);
    if (!student) return res.status(404).json({ error: 'Student not found' });

    const opts = generateRegistrationOptions({
      rpName,
      rpID,
      userID: String(student._id),
      userName: student.email,
      attestationType: 'indirect',
      // excludeCredentials: student.credentials.map(c=>({ id: base64url.toBuffer(c.id), type:'public-key' }))
    });

    challengeStore.set(String(student._id), opts.challenge);
    res.json(opts);
  } catch (err) {
    console.error('registrationOptions error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.verifyRegistration = async (req, res) => {
  try {
    const { studentId, attestation } = req.body;
    const student = await Student.findById(studentId);
    if (!student) return res.status(404).json({ error: 'Student not found' });

    const expectedChallenge = challengeStore.get(String(student._id));
    if (!expectedChallenge) return res.status(400).json({ error: 'No challenge found' });

    const verification = await verifyRegistrationResponse({
      credential: attestation,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID
    });

    const { verified, registrationInfo } = verification;
    if (verified && registrationInfo) {
      const { credentialPublicKey, credentialID, counter } = registrationInfo;
      student.credentials = student.credentials || [];
      student.credentials.push({ id: base64url.encode(credentialID), publicKey: base64url.encode(credentialPublicKey), counter });
      await student.save();
      challengeStore.delete(String(student._id));
      res.json({ verified: true });
    } else {
      res.status(400).json({ verified: false });
    }
  } catch (err) {
    console.error('verifyRegistration error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.authenticationOptions = async (req, res) => {
  try {
    const { studentId } = req.body;
    const student = await Student.findById(studentId);
    if (!student) return res.status(404).json({ error: 'Student not found' });

    const allowCredentials = (student.credentials || []).map(c => ({ id: base64url.toBuffer(c.id), type: 'public-key' }));
    const opts = generateAuthenticationOptions({
      rpID,
      allowCredentials
    });
    challengeStore.set(String(student._id), opts.challenge);
    res.json(opts);
  } catch (err) {
    console.error('authenticationOptions error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.verifyAuthentication = async (req, res) => {
  try {
    const { studentId, assertion } = req.body;
    const student = await Student.findById(studentId);
    if (!student) return res.status(404).json({ error: 'Student not found' });

    const expectedChallenge = challengeStore.get(String(student._id));
    if (!expectedChallenge) return res.status(400).json({ error: 'No challenge found' });

    const cred = (student.credentials || []).find(c => c.id === base64url.encode(assertion.rawId));
    if (!cred) return res.status(400).json({ error: 'Unknown credential' });

    const verification = await verifyAuthenticationResponse({
      credential: assertion,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      authenticator: {
        credentialPublicKey: base64url.toBuffer(cred.publicKey),
        credentialID: base64url.toBuffer(cred.id),
        counter: cred.counter || 0
      }
    });

    if (verification.verified) {
      // update counter
      cred.counter = verification.authenticationInfo.newCounter;
      await student.save();

      // log biometric success
      await BiometricLog.create({ student: student._id, verificationStatus: 'success', deviceInfo: assertion.clientExtensionResults || {} });
      challengeStore.delete(String(student._id));
      res.json({ verified: true });
    } else {
      await BiometricLog.create({ student: student._id, verificationStatus: 'failure', deviceInfo: assertion.clientExtensionResults || {} });
      res.status(401).json({ verified: false });
    }
  } catch (err) {
    console.error('verifyAuthentication error', err);
    res.status(500).json({ error: 'Server error' });
  }
};
