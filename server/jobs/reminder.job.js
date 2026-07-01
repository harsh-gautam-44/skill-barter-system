const nodemailer = require('nodemailer');
const Session = require('../models/Session.model');

module.exports = (agenda) => {
  agenda.define('send session reminder', async (job) => {
    const { sessionId } = job.attrs.data;

    try {
      const session = await Session.findById(sessionId)
        .populate('teacher', 'name email')
        .populate('learner', 'name email');

      if (!session || session.reminderSent || session.status !== 'scheduled') {
        return;
      }

      // Send email to both teacher and learner
      const transporter = nodemailer.createTransport({
        host: process.env.MAIL_HOST,
        port: process.env.MAIL_PORT,
        auth: {
          user: process.env.MAIL_USER,
          pass: process.env.MAIL_PASS,
        },
      });

      const mailOptions = {
        from: 'noreply@skillbarter.com',
        to: [session.teacher.email, session.learner.email],
        subject: 'Session Reminder - Starting in 1 Hour',
        html: `
          <h2>Session Reminder</h2>
          <p>Your session is starting in 1 hour!</p>
          <p><strong>Skill:</strong> ${session.skill}</p>
          <p><strong>Time:</strong> ${session.scheduledAt.toLocaleString()}</p>
          <p><strong>Duration:</strong> ${session.durationMinutes} minutes</p>
          <p><strong>Teacher:</strong> ${session.teacher.name}</p>
          <p><strong>Learner:</strong> ${session.learner.name}</p>
          ${session.meetingLink ? `<p><strong>Meeting Link:</strong> <a href="${session.meetingLink}">${session.meetingLink}</a></p>` : ''}
        `,
      };

      await transporter.sendMail(mailOptions);

      // Mark reminder as sent
      session.reminderSent = true;
      await session.save();

      console.log(`Reminder sent for session ${sessionId}`);
    } catch (error) {
      console.error('Error sending reminder:', error);
    }
  });
};
