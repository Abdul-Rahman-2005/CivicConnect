const cron = require('node-cron');
const Issue = require('../models/Issue');
const User = require('../models/User');
const { createNotification, emitRealtimeEvent } = require('./notificationService');
const { manualLog } = require('../middleware/logger');

const initEscalationEngine = () => {
  // Run every 6 hours
  cron.schedule('0 */6 * * *', async () => {
    console.log('Running Escalation Engine...');

    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

    try {
      const staleIssues = await Issue.find({
        status: 'Pending',
        isEscalated: false,
        createdAt: { $lt: threeDaysAgo },
      }).populate('assignedTo');

      if (staleIssues.length > 0) {
        console.log(`Escalating ${staleIssues.length} issues...`);

        for (const issue of staleIssues) {
          issue.isEscalated = true;
          issue.escalatedDate = new Date();
          issue.history.push({
            status: 'Pending',
            comment: 'Automatically escalated due to no action for 3 days',
          });
          await issue.save();
          
          // Log the escalation
          await manualLog({
            action: 'Automated Escalation',
            targetType: 'Issue',
            targetId: issue._id,
            metadata: { reason: 'No action for 3 days' }
          });

          // Find Higher Authority for this region
          // Assuming HA is matched by district of the assigned municipality
          if (issue.assignedTo && issue.assignedTo.location) {
            const has = await User.find({
              role: 'higher_authority',
              'location.district': issue.assignedTo.location.district,
              approvalStatus: 'approved'
            });

            for (const ha of has) {
              await createNotification({
                recipient: ha._id,
                role: 'higher_authority',
                title: 'Urgent: Issue Escalated',
                message: `An issue (${issue.category}) in ${issue.assignedTo.location.city} has been escalated due to inactivity.`,
                type: 'escalation',
                priority: 'urgent',
                relatedIssue: issue._id,
              });
            }

            // Realtime: alert all relevant parties
            emitRealtimeEvent('issue:escalated', {
              _id: issue._id, category: issue.category,
            }, ['admin_global', 'platform_global', `user_${issue.reportedBy}`]);
          }
        }
      }
    } catch (error) {
      console.error('Escalation Engine Error:', error);
    }
  });
};

module.exports = initEscalationEngine;
