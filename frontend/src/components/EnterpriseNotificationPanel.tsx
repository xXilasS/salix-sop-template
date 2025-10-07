import React, { useState, useEffect } from 'react';
import enterpriseNotificationService, { SmartNotification } from '../services/enterpriseNotification.service';

interface EnterpriseNotificationPanelProps {
  user: any;
  submissions: any[];
  isOpen: boolean;
  onClose: () => void;
}

const EnterpriseNotificationPanel: React.FC<EnterpriseNotificationPanelProps> = ({
  user,
  submissions,
  isOpen,
  onClose
}) => {
  const [notifications, setNotifications] = useState<SmartNotification[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && submissions.length > 0) {
      generateNotifications();
    }
  }, [isOpen, submissions, user]);

  const generateNotifications = async () => {
    setLoading(true);
    try {
      // Generate smart notifications based on current context
      const smartNotifications = enterpriseNotificationService.generateSmartNotifications(user, submissions);
      
      // Deliver notifications (in-app, email, push based on priority)
      await enterpriseNotificationService.deliverNotifications(smartNotifications, user);
      
      // Get all notifications for display
      const allNotifications = enterpriseNotificationService.getNotifications();
      setNotifications(allNotifications);
    } catch (error) {
      console.error('Error generating notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = (notificationId: string) => {
    enterpriseNotificationService.markAsRead(notificationId);
    setNotifications(enterpriseNotificationService.getNotifications());
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'fas fa-exclamation-triangle text-red-500';
      case 'high':
        return 'fas fa-exclamation-circle text-orange-500';
      case 'medium':
        return 'fas fa-info-circle text-blue-500';
      default:
        return 'fas fa-bell text-gray-500';
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'submission_update':
        return 'fas fa-file-alt';
      case 'team_activity':
        return 'fas fa-users';
      case 'compliance_alert':
        return 'fas fa-shield-alt';
      case 'audit_reminder':
        return 'fas fa-clipboard-check';
      case 'correction_request':
        return 'fas fa-edit';
      case 'approval_request':
        return 'fas fa-check-circle';
      default:
        return 'fas fa-bell';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center">
            <i className="fas fa-bell text-blue-600 text-xl mr-3"></i>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Smart Notifications</h3>
              <p className="text-sm text-gray-600">
                Enterprise compliance and collaboration alerts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center space-x-3">
                <i className="fas fa-spinner fa-spin text-blue-600"></i>
                <span className="text-gray-600">Analyzing submissions for smart notifications...</span>
              </div>
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-12">
              <i className="fas fa-check-circle text-green-500 text-4xl mb-4"></i>
              <h4 className="text-lg font-medium text-gray-900 mb-2">All Caught Up!</h4>
              <p className="text-gray-600">
                No urgent notifications at this time. Your team's compliance is on track.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`border rounded-lg p-4 transition-all duration-200 ${
                    notification.read 
                      ? 'bg-gray-50 border-gray-200' 
                      : 'bg-white border-blue-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      {/* Type Icon */}
                      <div className="flex-shrink-0 mt-1">
                        <i className={`${getTypeIcon(notification.type)} text-gray-600`}></i>
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <h4 className={`text-sm font-medium ${
                            notification.read ? 'text-gray-700' : 'text-gray-900'
                          }`}>
                            {notification.title}
                          </h4>
                          
                          {/* Priority Badge */}
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
                            getPriorityBadge(notification.priority)
                          }`}>
                            {notification.priority.toUpperCase()}
                          </span>

                          {/* Action Required Badge */}
                          {notification.actionRequired && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800 border border-yellow-200">
                              <i className="fas fa-exclamation-triangle mr-1"></i>
                              Action Required
                            </span>
                          )}
                        </div>

                        <p className={`text-sm ${
                          notification.read ? 'text-gray-500' : 'text-gray-700'
                        }`}>
                          {notification.message}
                        </p>

                        {/* Metadata */}
                        {notification.metadata && (
                          <div className="mt-2 text-xs text-gray-500">
                            {notification.metadata.submissionCount && (
                              <span className="mr-4">
                                <i className="fas fa-file-alt mr-1"></i>
                                {notification.metadata.submissionCount} submissions
                              </span>
                            )}
                            {notification.metadata.approvalRate && (
                              <span className="mr-4">
                                <i className="fas fa-chart-line mr-1"></i>
                                {notification.metadata.approvalRate.toFixed(1)}% approval rate
                              </span>
                            )}
                          </div>
                        )}

                        {/* Timestamp */}
                        <div className="mt-2 text-xs text-gray-400">
                          <i className="fas fa-clock mr-1"></i>
                          {notification.timestamp.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-2 ml-4">
                      {/* Priority Indicator */}
                      <div className="flex-shrink-0">
                        <i className={getPriorityIcon(notification.priority)}></i>
                      </div>

                      {/* Mark as Read */}
                      {!notification.read && (
                        <button
                          onClick={() => handleMarkAsRead(notification.id)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                          title="Mark as read"
                        >
                          <i className="fas fa-check"></i>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              <i className="fas fa-info-circle mr-1"></i>
              Notifications are generated based on your role and current submission status
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => enterpriseNotificationService.clearOldNotifications()}
                className="text-sm text-gray-600 hover:text-gray-800"
              >
                Clear Old
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnterpriseNotificationPanel;
