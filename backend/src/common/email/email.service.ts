import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    // Nodemailer SMTP transport (Gmail App Password, Resend SMTP, or any SMTP provider)
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      this.transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: Number(process.env.EMAIL_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });
    }
  }

  private async send(to: string, subject: string, html: string) {
    if (!this.transporter) {
      this.logger.warn(
        `Email not configured — skipping send to ${to}: "${subject}"`,
      );
      return;
    }
    try {
      await this.transporter.sendMail({
        from: process.env.EMAIL_FROM || '"Task Manager" <no-reply@taskmanager.com>',
        to,
        subject,
        html,
      });
      this.logger.log(`Email sent to ${to}: "${subject}"`);
    } catch (error) {
      // Never let an email failure break the primary task flow
      this.logger.error(`Failed to send email to ${to}`, error as Error);
    }
  }

  async sendTaskCreatedEmail(to: string, taskTitle: string) {
    await this.send(
      to,
      `Task Created: ${taskTitle}`,
      `<p>Hi,</p><p>Your task "<strong>${taskTitle}</strong>" was created successfully.</p>`,
    );
  }

  async sendTaskCompletedEmail(to: string, taskTitle: string) {
    await this.send(
      to,
      `Task Completed: ${taskTitle}`,
      `<p>Hi,</p><p>Great job! Your task "<strong>${taskTitle}</strong>" has been marked as <strong>DONE</strong>.</p>`,
    );
  }
}
