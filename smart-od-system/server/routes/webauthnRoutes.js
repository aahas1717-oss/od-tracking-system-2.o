const express = require('express');
const router = express.Router();
const webauthn = require('../controllers/webauthnController');

router.post('/register/options', webauthn.registrationOptions);
router.post('/register/verify', webauthn.verifyRegistration);
router.post('/auth/options', webauthn.authenticationOptions);
router.post('/auth/verify', webauthn.verifyAuthentication);

module.exports = router;
