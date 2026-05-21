const router = require('express').Router();
const agentController = require('../controllers/agentController');
const profilePicUpload = require('../utils/profilePicUpload');

const handleProfilePicUpload = (req, res, next) => {
  profilePicUpload.single('profile_pic')(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        ok: false,
        error: error.message,
      });
    }

    return next();
  });
};

router.put('/details/edit', agentController.editAgentDetails);
router.post('/bank-details/save', agentController.saveBankDetails);
router.put('/bank-details/edit', agentController.editBankDetails);
// router.post('/profile-pic/save', handleProfilePicUpload, agentController.saveProfilePicture);
router.put('/profile-pic/edit', handleProfilePicUpload, agentController.editProfilePicture);

module.exports = router;
