/**
 * ENTERPRISE NOTIFICATION SERVICE
 * Smart notification system for collaborative SOP management
 * Optimized for meat processing facility compliance requirements
 */

interface NotificationPreferences {
  submissionUpdates: boolean;
  teamActivity: boolean;
  complianceAlerts: boolean;
  auditReminders: boolean;
  correctionRequests: boolean;
  approvalRequests: boolean;
}

interface SmartNotification {
  id: string;
  type: 'submission_update' | 'team_activity' | 'compliance_alert' | 'audit_reminder' | 'correction_request' | 'approval_request';
  priority: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  submissionId?: string;
  userId?: string;
  timestamp: Date;
  read: boolean;
  actionRequired: boolean;
  expiresAt?: Date;
  metadata?: Record<string, any>;
}

class EnterpriseNotificationService {
  private notifications: SmartNotification[] = [];
  private preferences: NotificationPreferences = {
    submissionUpdates: true,
    teamActivity: true,
    complianceAlerts: true,
    auditReminders: true,
    correctionRequests: true,
    approvalRequests: true
  };

  /**
   * SMART NOTIFICATION LOGIC FOR QA TEAMS
   * Determines relevant notifications based on user role and submission context
   */
  generateSmartNotifications(user: any, submissions: any[]): SmartNotification[] {
    const notifications: SmartNotification[] = [];
    const now = new Date();

    // QA TEAM COLLABORATIVE NOTIFICATIONS
    if (user.role === 'qa') {
      
      // 1. PEER SUBMISSIONS REQUIRING ATTENTION
      const peerSubmissions = submissions.filter(sub => 
        sub.submittedBy._id !== user._id && 
        ['submitted', 'requires-correction'].includes(sub.status)
      );

      if (peerSubmissions.length > 0) {
        notifications.push({
          id: `peer-submissions-${Date.now()}`,
          type: 'team_activity',
          priority: 'medium',
          title: 'Team Submissions Need Review',
          message: `${peerSubmissions.length} submissions from team members may need peer review or support`,
          timestamp: now,
          read: false,
          actionRequired: true,
          metadata: {
            submissionCount: peerSubmissions.length,
            submissionIds: peerSubmissions.map(s => s._id)
          }
        });
      }

      // 2. OVERDUE CORRECTIONS
      const overdueCorrections = submissions.filter(sub => {
        if (sub.status !== 'requires-correction' || !sub.correctionDeadline) return false;
        return new Date(sub.correctionDeadline) < now;
      });

      if (overdueCorrections.length > 0) {
        notifications.push({
          id: `overdue-corrections-${Date.now()}`,
          type: 'compliance_alert',
          priority: 'high',
          title: 'Overdue Corrections Detected',
          message: `${overdueCorrections.length} submissions have passed their correction deadline`,
          timestamp: now,
          read: false,
          actionRequired: true,
          metadata: {
            overdueCount: overdueCorrections.length,
            submissionIds: overdueCorrections.map(s => s._id)
          }
        });
      }

      // 3. COMPLIANCE PATTERN ALERTS
      const recentRejections = submissions.filter(sub => {
        const daysSinceReview = sub.reviewDate ? 
          (now.getTime() - new Date(sub.reviewDate).getTime()) / (1000 * 60 * 60 * 24) : 999;
        return sub.status === 'rejected' && daysSinceReview <= 7;
      });

      if (recentRejections.length >= 3) {
        notifications.push({
          id: `compliance-pattern-${Date.now()}`,
          type: 'compliance_alert',
          priority: 'critical',
          title: 'Compliance Pattern Alert',
          message: `${recentRejections.length} rejections in the past week may indicate systemic issues`,
          timestamp: now,
          read: false,
          actionRequired: true,
          metadata: {
            rejectionCount: recentRejections.length,
            pattern: 'high_rejection_rate'
          }
        });
      }
    }

    // SUPERVISOR/MANAGER NOTIFICATIONS
    if (['supervisor', 'manager', 'admin'].includes(user.role)) {
      
      // 1. PENDING APPROVALS
      const pendingApprovals = submissions.filter(sub => 
        ['submitted', 'in-review'].includes(sub.status)
      );

      if (pendingApprovals.length > 0) {
        notifications.push({
          id: `pending-approvals-${Date.now()}`,
          type: 'approval_request',
          priority: 'medium',
          title: 'Submissions Awaiting Approval',
          message: `${pendingApprovals.length} submissions are waiting for management review`,
          timestamp: now,
          read: false,
          actionRequired: true,
          metadata: {
            pendingCount: pendingApprovals.length,
            submissionIds: pendingApprovals.map(s => s._id)
          }
        });
      }

      // 2. TEAM PERFORMANCE INSIGHTS
      const teamSubmissions = submissions.filter(sub => {
        const daysSinceSubmission = sub.submissionDate ? 
          (now.getTime() - new Date(sub.submissionDate).getTime()) / (1000 * 60 * 60 * 24) : 999;
        return daysSinceSubmission <= 30;
      });

      const approvalRate = teamSubmissions.length > 0 ? 
        (teamSubmissions.filter(s => s.status === 'approved').length / teamSubmissions.length) * 100 : 0;

      if (approvalRate < 80 && teamSubmissions.length >= 5) {
        notifications.push({
          id: `team-performance-${Date.now()}`,
          type: 'compliance_alert',
          priority: 'medium',
          title: 'Team Performance Alert',
          message: `Approval rate is ${approvalRate.toFixed(1)}% - consider additional training or process review`,
          timestamp: now,
          read: false,
          actionRequired: false,
          metadata: {
            approvalRate: approvalRate,
            totalSubmissions: teamSubmissions.length,
            period: '30_days'
          }
        });
      }
    }

    // USDA INSPECTOR NOTIFICATIONS
    if (user.role === 'usda') {
      
      // 1. NEW SUBMISSIONS FOR REVIEW
      const newSubmissions = submissions.filter(sub => {
        const hoursSinceSubmission = sub.submissionDate ? 
          (now.getTime() - new Date(sub.submissionDate).getTime()) / (1000 * 60 * 60) : 999;
        return sub.status === 'submitted' && hoursSinceSubmission <= 24;
      });

      if (newSubmissions.length > 0) {
        notifications.push({
          id: `new-submissions-${Date.now()}`,
          type: 'audit_reminder',
          priority: 'medium',
          title: 'New Submissions for Inspection',
          message: `${newSubmissions.length} new submissions are ready for regulatory review`,
          timestamp: now,
          read: false,
          actionRequired: true,
          metadata: {
            newCount: newSubmissions.length,
            submissionIds: newSubmissions.map(s => s._id)
          }
        });
      }
    }

    return notifications;
  }

  /**
   * ENTERPRISE NOTIFICATION DELIVERY
   * Handles in-app, email, and push notifications based on priority
   */
  async deliverNotifications(notifications: SmartNotification[], user: any): Promise<void> {
    for (const notification of notifications) {
      // In-app notification (always delivered)
      this.addToInAppQueue(notification);

      // Email notifications for high/critical priority
      if (['high', 'critical'].includes(notification.priority)) {
        await this.sendEmailNotification(notification, user);
      }

      // Push notifications for critical items
      if (notification.priority === 'critical') {
        await this.sendPushNotification(notification, user);
      }
    }
  }

  private addToInAppQueue(notification: SmartNotification): void {
    this.notifications.unshift(notification);
    
    // Keep only last 50 notifications
    if (this.notifications.length > 50) {
      this.notifications = this.notifications.slice(0, 50);
    }
  }

  private async sendEmailNotification(notification: SmartNotification, user: any): Promise<void> {
    // Email notification logic would go here
    console.log(`Email notification sent to ${user.email}:`, notification.title);
  }

  private async sendPushNotification(notification: SmartNotification, user: any): Promise<void> {
    // Push notification logic would go here
    console.log(`Push notification sent to ${user.name}:`, notification.title);
  }

  /**
   * GET NOTIFICATIONS FOR USER
   */
  getNotifications(): SmartNotification[] {
    return this.notifications.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * MARK NOTIFICATION AS READ
   */
  markAsRead(notificationId: string): void {
    const notification = this.notifications.find(n => n.id === notificationId);
    if (notification) {
      notification.read = true;
    }
  }

  /**
   * GET UNREAD COUNT
   */
  getUnreadCount(): number {
    return this.notifications.filter(n => !n.read).length;
  }

  /**
   * UPDATE NOTIFICATION PREFERENCES
   */
  updatePreferences(newPreferences: Partial<NotificationPreferences>): void {
    this.preferences = { ...this.preferences, ...newPreferences };
  }

  /**
   * CLEAR OLD NOTIFICATIONS
   */
  clearOldNotifications(): void {
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    this.notifications = this.notifications.filter(n => 
      n.timestamp > oneWeekAgo || !n.read
    );
  }
}

export default new EnterpriseNotificationService();
export type { SmartNotification, NotificationPreferences };
