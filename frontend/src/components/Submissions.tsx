import { useState, useEffect } from 'react';
import sopDataService from '../services/sopData.service';
import { SOPSubmission } from '../types/sop.types';
import printService from '../services/print.service';
import { showSuccessAlert } from '../components/AlertManager';
import FormDataDisplay from './FormDataDisplay';
import AIComplianceInsights from './AIComplianceInsights';
import ComplianceTrends from './ComplianceTrends';
import EnterpriseNotificationPanel from './EnterpriseNotificationPanel';
import enterpriseNotificationService from '../services/enterpriseNotification.service';
import { useFeatures } from '../contexts/FeatureContext';

interface SubmissionsProps {
  user: any;
  selectedSubmissionId?: string | null;
  onClearSelection?: () => void;
}

const Submissions: React.FC<SubmissionsProps> = ({ user, selectedSubmissionId, onClearSelection }) => {
  const [submissions, setSubmissions] = useState<SOPSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState<SOPSubmission | null>(null);
  const [activeFilter, setActiveFilter] = useState('all');

  // ENTERPRISE FILTERING STATE - Enhanced for collaborative access
  const [viewMode, setViewMode] = useState<'all' | 'mine' | 'team'>('all');
  const [submitterFilter, setSubmitterFilter] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'month' | 'all'>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Track unique submitters for filtering
  const [uniqueSubmitters, setUniqueSubmitters] = useState<Array<{id: string, name: string, email: string}>>([]);

  // Enterprise notification system
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  
  // Get feature flags
  const { features } = useFeatures();

  useEffect(() => {
    fetchSubmissions();

    // Check if we need to focus on a specific submission from notification
    const focusSubmissionId = sessionStorage.getItem('focusSubmissionId');
    if (focusSubmissionId) {
      console.log('📋 Focusing on submission from notification:', focusSubmissionId);
      // Clear the focus ID after using it
      sessionStorage.removeItem('focusSubmissionId');

      // Wait for submissions to load, then find and select the submission
      setTimeout(() => {
        const element = document.getElementById(`submission-${focusSubmissionId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          // Add a highlight effect
          element.classList.add('ring-2', 'ring-blue-500', 'ring-opacity-50');
          setTimeout(() => {
            element.classList.remove('ring-2', 'ring-blue-500', 'ring-opacity-50');
          }, 3000);
        }
      }, 1000); // Increased delay to ensure submissions are loaded
    }
  }, [user]);

  // Handle selectedSubmissionId from Dashboard navigation
  useEffect(() => {
    if (selectedSubmissionId && submissions.length > 0) {
      const submission = submissions.find(s => s._id === selectedSubmissionId);
      if (submission) {
        setSelectedSubmission(submission);
      }
    }
  }, [selectedSubmissionId, submissions]);

  const fetchSubmissions = async () => {
    try {
      // ENTERPRISE DATA FETCHING - Enhanced with filtering parameters
      const queryParams = new URLSearchParams();

      // Add filters based on current state
      if (activeFilter !== 'all') {
        queryParams.append('status', activeFilter);
      }

      if (submitterFilter) {
        queryParams.append('submittedBy', submitterFilter);
      }

      // Add date filtering
      if (dateFilter !== 'all') {
        const now = new Date();
        let startDate: Date;

        switch (dateFilter) {
          case 'today':
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            break;
          case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case 'month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
          default:
            startDate = new Date(0);
        }

        queryParams.append('startDate', startDate.toISOString());
      }

      // Use unified data service with enhanced parameters
      const submissionsData = await sopDataService.getSubmissions(queryParams.toString());
      setSubmissions(submissionsData);

      // Extract unique submitters for filtering UI
      const submitters = submissionsData
        .map(sub => sub.submittedBy)
        .filter((submitter, index, self) =>
          submitter && self.findIndex(s => s._id === submitter._id) === index
        )
        .map(submitter => ({
          id: submitter._id,
          name: submitter.name,
          email: submitter.email
        }));

      setUniqueSubmitters(submitters);

      // Update notification count based on smart notifications
      if (submissionsData.length > 0) {
        const smartNotifications = enterpriseNotificationService.generateSmartNotifications(user, submissionsData);
        setNotificationCount(smartNotifications.filter(n => !n.read).length);
      }

    } catch (error) {
      console.error('Error fetching submissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterSubmissions = (filter: string) => {
    setActiveFilter(filter);
  };

  // ENTERPRISE FILTERING LOGIC - Enhanced for collaborative access
  const filteredSubmissions = submissions.filter(submission => {
    // Status filter
    if (activeFilter !== 'all' && submission.status !== activeFilter) {
      return false;
    }

    // View mode filter
    if (viewMode === 'mine' && submission.submittedBy?._id !== user._id) {
      return false;
    }

    // Submitter filter
    if (submitterFilter && submission.submittedBy?._id !== submitterFilter) {
      return false;
    }

    // Search term filter (searches in form type, submitter name, and status)
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const formTypeMatch = getFormTypeTitle(submission.formType || '').toLowerCase().includes(searchLower);
      const submitterMatch = submission.submittedBy?.name?.toLowerCase().includes(searchLower);
      const statusMatch = submission.status.toLowerCase().includes(searchLower);

      if (!formTypeMatch && !submitterMatch && !statusMatch) {
        return false;
      }
    }

    return true;
  });

  // Use unified status badge and date formatting
  const getStatusBadge = (status: string) => {
    return sopDataService.getStatusBadge(status);
  };

  const formatDate = (dateString: string) => {
    return sopDataService.formatDate(dateString);
  };

  // Use centralized display name mapping
  const getFormTypeTitle = (formType: string): string => {
    return sopDataService.getSOPDisplayName(formType);
  };

  const viewSubmissionDetails = (submission: SOPSubmission) => {
    setSelectedSubmission(submission);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Render detailed submission view
  if (selectedSubmission) {
    return (
      <div className="space-y-6">
        {/* Back Button */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              setSelectedSubmission(null);
              onClearSelection?.();
            }}
            className="flex items-center text-blue-600 hover:text-blue-800 transition-colors duration-200"
          >
            <i className="fas fa-arrow-left mr-2"></i>
            Back to Submissions
          </button>
          <div className="text-sm text-gray-500">
            Submission ID: {selectedSubmission._id}
          </div>
        </div>

        {/* Submission Details */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-800 px-6 py-4">
            <h2 className="text-xl font-bold text-white">
              {(typeof selectedSubmission.template === 'object' ? selectedSubmission.template?.title : null) || getFormTypeTitle(selectedSubmission.formData?.formType) || 'SOP Form Submission'}
            </h2>
            <p className="text-blue-100 text-sm mt-1">
              Document: {selectedSubmission.documentNumber} •
              Submitted: {formatDate(selectedSubmission.submissionDate.toString())}
            </p>
          </div>

          <div className="p-6">
            {/* Status and Metadata */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-700 mb-1">Status</h3>
                <span className={getStatusBadge(selectedSubmission.status)}>
                  {selectedSubmission.status.charAt(0).toUpperCase() + selectedSubmission.status.slice(1).replace('-', ' ')}
                </span>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-700 mb-1">Category</h3>
                <p className="text-sm text-gray-900">{(typeof selectedSubmission.template === 'object' ? selectedSubmission.template?.category : null) || 'N/A'}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-700 mb-1">Completion Date</h3>
                <p className="text-sm text-gray-900">{formatDate(selectedSubmission.completionDate.toString())}</p>
              </div>
            </div>

            {/* Review Comments */}
            {selectedSubmission.reviewComments && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <h3 className="text-sm font-medium text-yellow-800 mb-2">
                  <i className="fas fa-comment mr-2"></i>Review Comments
                </h3>
                <p className="text-sm text-yellow-700">{selectedSubmission.reviewComments}</p>
              </div>
            )}

            {/* Form Data */}
            <div className="border border-gray-200 rounded-lg p-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Submitted Form Data</h3>

              {/* Render different form types */}
              {selectedSubmission.formData.formType === 'weight-formulation-record-log' && (
                <div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Submitter</label>
                      <p className="text-sm text-gray-900">{selectedSubmission.formData.submitterName}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Submission Date</label>
                      <p className="text-sm text-gray-900">{selectedSubmission.formData.submissionDate}</p>
                    </div>
                  </div>

                  {selectedSubmission.formData.entries && selectedSubmission.formData.entries.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="min-w-full border border-gray-300">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 border-r">Date</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 border-r">Belly Weight</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 border-r">Cure Weight</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 border-r">Lot #</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 border-r">Monitor Initials</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 border-r">Deviation/Action</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-700">Verification</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedSubmission.formData.entries.map((entry: any, index: number) => (
                            <tr key={index} className="border-b">
                              <td className="px-4 py-2 text-sm border-r">{entry.date || '-'}</td>
                              <td className="px-4 py-2 text-sm border-r">{entry.bellyWeight || '-'}</td>
                              <td className="px-4 py-2 text-sm border-r">{entry.cureWeight || '-'}</td>
                              <td className="px-4 py-2 text-sm border-r">{entry.lotNumber || '-'}</td>
                              <td className="px-4 py-2 text-sm border-r">{entry.monitorInitials || '-'}</td>
                              <td className="px-4 py-2 text-sm border-r">{entry.deviationCorrectiveAction || '-'}</td>
                              <td className="px-4 py-2 text-sm">{entry.verificationInitials || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {selectedSubmission.formData.formType === 'cooler-temperature' && (
                <div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Date</label>
                      <p className="text-sm text-gray-900">{selectedSubmission.formData.formData?.date}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Shift</label>
                      <p className="text-sm text-gray-900">{selectedSubmission.formData.formData?.shift}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Location</label>
                      <p className="text-sm text-gray-900">{selectedSubmission.formData.formData?.location}</p>
                    </div>
                  </div>

                  {selectedSubmission.formData.entries && selectedSubmission.formData.entries.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="min-w-full border border-gray-300">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 border-r">Date</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 border-r">Time</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 border-r">Temperature</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 border-r">Initials</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-700">Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedSubmission.formData.entries.map((entry: any, index: number) => (
                            <tr key={index} className="border-b">
                              <td className="px-4 py-2 text-sm border-r">{entry.date || '-'}</td>
                              <td className="px-4 py-2 text-sm border-r">{entry.time || '-'}</td>
                              <td className="px-4 py-2 text-sm border-r">{entry.temperature || '-'}°F</td>
                              <td className="px-4 py-2 text-sm border-r">{entry.initials || '-'}</td>
                              <td className="px-4 py-2 text-sm">{entry.notes || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Generic form data display for other types */}
              {!selectedSubmission.formData.formType ||
               (!['weight-formulation-record-log', 'cooler-temperature'].includes(selectedSubmission.formData.formType)) && (
                <FormDataDisplay
                  formData={selectedSubmission.formData}
                  title="Form Data"
                  className="bg-gray-50"
                />
              )}
            </div>

            {/* AI Compliance Insights - Only show if feature is enabled */}
            {features.aiInsightsEnabled && (
              <div className="mt-6">
                <AIComplianceInsights 
                  submissionId={selectedSubmission._id} 
                  onReanalyze={() => {
                    showSuccessAlert('Analysis Complete', 'AI compliance analysis has been updated');
                  }}
                />
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end space-x-4 mt-6">
              <button
                onClick={() => {
                  setSelectedSubmission(null);
                  onClearSelection?.();
                }}
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors duration-200"
              >
                Close
              </button>
              <button
                onClick={() => {
                  printService.printSubmission(selectedSubmission);
                  showSuccessAlert('Print Started', 'SOP submission is being prepared for printing');
                }}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors duration-200"
              >
                <i className="fas fa-print mr-2"></i>Print PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Compliance Trends Panel */}
      <ComplianceTrends 
        filters={{
          submittedBy: user._id
        }}
      />
      
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-lg font-semibold">
              {user?.role === 'qa' ? 'Team SOP Submissions' : 'SOP Submissions'}
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {user?.role === 'qa'
                ? 'Collaborative access to all facility submissions for peer review and audit support'
                : 'Track submitted SOP forms and their approval status'
              }
            </p>
            {user?.role === 'qa' && (
              <div className="flex items-center mt-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                <i className="fas fa-users mr-1"></i>
                Enterprise Collaborative Access - View all team submissions
              </div>
            )}
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm text-gray-500">
              Showing: {filteredSubmissions.length} of {submissions.length} submissions
            </div>

            {/* Enterprise Smart Notifications Button */}
            <button
              onClick={() => setShowNotifications(true)}
              className="relative flex items-center px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            >
              <i className="fas fa-bell mr-2"></i>
              Smart Alerts
              {notificationCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {notificationCount > 9 ? '9+' : notificationCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ENTERPRISE FILTERING CONTROLS */}
        <div className="mb-6 space-y-4">
          {/* View Mode Toggle for QA Users */}
          {user?.role === 'qa' && (
            <div className="flex items-center space-x-4">
              <span className="text-sm font-medium text-gray-700">View:</span>
              <div className="flex space-x-2">
                <button
                  onClick={() => setViewMode('all')}
                  className={`px-3 py-1 text-sm rounded-md ${
                    viewMode === 'all'
                      ? 'bg-blue-100 text-blue-700 border border-blue-300'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <i className="fas fa-building mr-1"></i>
                  All Facility
                </button>
                <button
                  onClick={() => setViewMode('mine')}
                  className={`px-3 py-1 text-sm rounded-md ${
                    viewMode === 'mine'
                      ? 'bg-blue-100 text-blue-700 border border-blue-300'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <i className="fas fa-user mr-1"></i>
                  My Submissions
                </button>
              </div>
            </div>
          )}

          {/* Enhanced Search and Filters */}
          <div className="flex flex-wrap gap-4 items-center">
            {/* Search */}
            <div className="flex-1 min-w-64">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search submissions, submitters, or status..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <i className="fas fa-search absolute left-3 top-3 text-gray-400"></i>
              </div>
            </div>

            {/* Submitter Filter */}
            {user?.role === 'qa' && uniqueSubmitters.length > 0 && (
              <div className="min-w-48">
                <select
                  value={submitterFilter}
                  onChange={(e) => setSubmitterFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Submitters</option>
                  {uniqueSubmitters.map(submitter => (
                    <option key={submitter.id} value={submitter.id}>
                      {submitter.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Date Filter */}
            <div className="min-w-32">
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
            </div>

            {/* Clear Filters */}
            {(searchTerm || submitterFilter || dateFilter !== 'all' || viewMode !== 'all') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSubmitterFilter('');
                  setDateFilter('all');
                  setViewMode('all');
                }}
                className="px-3 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                <i className="fas fa-times mr-1"></i>
                Clear Filters
              </button>
            )}
          </div>
        </div>

      {/* Filter Tabs */}
      <div className="mb-6">
        <div className="flex border-b border-gray-200">
          {['all', 'draft', 'submitted', 'in-review', 'approved', 'rejected', 'requires-correction'].map((filter) => (
            <button
              key={filter}
              onClick={() => filterSubmissions(filter)}
              className={`px-4 py-2 text-sm font-medium capitalize ${
                activeFilter === filter
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {filter.replace('-', ' ')}
              <span className="ml-1 text-xs">
                ({filter === 'all' ? submissions.length : submissions.filter(s => s.status === filter).length})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Submissions Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                SOP ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Title
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Category
              </th>
              {user?.role === 'qa' && (
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Submitter
                </th>
              )}
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Submitted
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredSubmissions.map((submission) => (
              <tr
                key={submission._id}
                id={`submission-${submission._id}`}
                className="hover:bg-gray-50 transition-all duration-200"
              >
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {submission.documentNumber}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {(typeof submission.template === 'object' ? submission.template?.title : null) || getFormTypeTitle(submission.formData?.formType) || 'SOP Form'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {(typeof submission.template === 'object' ? submission.template?.category : null) || 'N/A'}
                </td>
                {user?.role === 'qa' && (
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-8 w-8">
                        <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                          <span className="text-xs font-medium text-gray-700">
                            {submission.submittedBy?.name?.charAt(0)?.toUpperCase() || '?'}
                          </span>
                        </div>
                      </div>
                      <div className="ml-3">
                        <div className="text-sm font-medium text-gray-900">
                          {submission.submittedBy?.name || 'Unknown'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {submission.submittedBy?.email || ''}
                        </div>
                      </div>
                      {submission.submittedBy?._id === user._id && (
                        <div className="ml-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                            You
                          </span>
                        </div>
                      )}
                    </div>
                  </td>
                )}
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {submission.submissionDate ? formatDate(submission.submissionDate.toString()) : 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={getStatusBadge(submission.status || 'pending')}>
                    {submission.status ? submission.status.charAt(0).toUpperCase() + submission.status.slice(1).replace('-', ' ') : 'Pending'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <div className="flex space-x-2">
                    <button
                      onClick={() => viewSubmissionDetails(submission)}
                      className="bg-blue-100 hover:bg-blue-200 text-blue-700 px-3 py-1 rounded-md transition-colors duration-200 flex items-center"
                    >
                      <i className="fas fa-eye mr-1"></i>View
                    </button>
                    {submission.status === 'requires-correction' && (
                      <button className="bg-orange-100 hover:bg-orange-200 text-orange-700 px-3 py-1 rounded-md transition-colors duration-200 flex items-center">
                        <i className="fas fa-edit mr-1"></i>Edit
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        printService.printSubmission(submission);
                        showSuccessAlert('Print Started', 'SOP submission is being prepared for printing');
                      }}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-md transition-colors duration-200 flex items-center"
                    >
                      <i className="fas fa-print mr-1"></i>Print
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredSubmissions.length === 0 && (
        <div className="text-center py-12">
          <i className="fas fa-file-alt text-6xl text-gray-300 mb-4"></i>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No Submissions Found</h3>
          <p className="text-gray-500">
            {activeFilter === 'all'
              ? 'You haven\'t submitted any SOPs yet.'
              : `No submissions with status "${activeFilter.replace('-', ' ')}" found.`
            }
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors duration-200"
          >
            <i className="fas fa-refresh mr-2"></i>Refresh
          </button>
        </div>
      )}
    </div>

    {/* Enterprise Smart Notification Panel */}
    <EnterpriseNotificationPanel
      user={user}
      submissions={submissions}
      isOpen={showNotifications}
      onClose={() => setShowNotifications(false)}
    />
    </div>
  );
};

export default Submissions;
