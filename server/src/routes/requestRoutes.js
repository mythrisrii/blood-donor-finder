const express = require('express');
const controller = require('../controllers/requestController');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.param('id', validateObjectId);

router.route('/').post(controller.createRequest).get(controller.listRequests);
router.patch('/:id/fulfil', controller.fulfilRequest);
router.get('/:id/matches', controller.findMatches);

module.exports = router;
