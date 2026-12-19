const express = require('express');
const controller = require('../controllers/donorController');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.param('id', validateObjectId);

router.route('/').post(controller.registerDonor).get(controller.searchDonors);
router.get('/:id', controller.getDonor);
router.patch('/:id/availability', controller.setAvailability);
router.post('/:id/donations', controller.recordDonation);

module.exports = router;
