import React, { useState, useEffect } from 'react';
import TenantManagement from './admin/TenantManagement';
import LocationManagement from './admin/LocationManagement';
import SOPDatabaseBackup from './admin/SOPDatabaseBackup';
import AdminPasswordResetModal from './AdminPasswordResetModal';
import TemplateBuilder from './TemplateBuilder';
import FieldConfigurator from './FieldConfigurator';
import { showSuccessAlert, showErrorAlert, showWarningAlert } from './AlertManager';
import { themeClasses } from '../utils/themeClasses';

interface User {
  _id: string;
  name: string;
  email: string;
  role?: string; // Make role optional to handle undefined cases
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
}

interface SystemStats {
  totalUsers: number;
  totalSubmissions: number;
  totalTemplates: number;
  activeUsers: number;
  pendingApprovals: number;
  systemUptime: string;
}

interface AdminPanelProps {
  user: {
    _id?: string;
    id?: string;
    name?: string;
    email?: string;
    role?: string;
  } | null;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'templates' | 'tenants' | 'locations' | 'system'>('overview');
  const [users, setUsers] = useState<User[]>([]);
  const [systemStats, setSystemStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showPasswordResetModal, setShowPasswordResetModal] = useState(false);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'viewer',
    password: ''
  });

  // Template management state
  const [templates, setTemplates] = useState<any[]>([]);
  const [filteredTemplates, setFilteredTemplates] = useState<any[]>([]);
  const [templateSearchTerm, setTemplateSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showCreateTemplateModal, setShowCreateTemplateModal] = useState(false);
  const [showEditTemplateModal, setShowEditTemplateModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [templateLoading, setTemplateLoading] = useState(false);
  const [newTemplate, setNewTemplate] = useState({
    title: '',
    description: '',
    documentNumber: '',
    category: 'other',
    formType: 'standard',
    reviewFrequency: 'daily',
    sections: []
  });

  // Template Builder state
  const [showTemplateBuilder, setShowTemplateBuilder] = useState(false);
  const [builderTemplate, setBuilderTemplate] = useState<any>(null);
  const [showFieldConfigurator, setShowFieldConfigurator] = useState(false);
  const [configuringField, setConfiguringField] = useState<any>(null);

  // Check if user has admin access
  console.log('🔍 AdminPanel - User object:', user);
  console.log('🔍 AdminPanel - User role:', user?.role);
  console.log('🔍 AdminPanel - User role type:', typeof user?.role);

  // Temporary fix: Allow access for admin@salix.com while we fix role issue
  const userRole = user?.role?.toString().toLowerCase();
  const isAdminByRole = userRole === 'admin' || userRole === 'administrator' || user?.role === 'admin';
  const isAdminByEmail = user?.email === 'admin@salix.com' || user?.email === 'admin@example.com';
  const isAdmin = isAdminByRole || isAdminByEmail;
  console.log('🔍 AdminPanel - Is admin?', isAdmin, '(by role:', isAdminByRole, ', by email:', isAdminByEmail, ')');

  useEffect(() => {
    if (isAdmin) {
      fetchSystemStats();
      fetchUsers();
      fetchTemplates();
    }
  }, [isAdmin]);

  // Filter templates when search term or category changes
  useEffect(() => {
    filterTemplates(templateSearchTerm, selectedCategory);
  }, [templates, templateSearchTerm, selectedCategory]);

  const fetchSystemStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSystemStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching system stats:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      showErrorAlert('Error', 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleUserStatusToggle = async (userId: string, currentStatus: boolean) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/admin/users/${userId}/toggle-status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ isActive: !currentStatus })
      });

      if (response.ok) {
        showSuccessAlert(
          'User Updated',
          `User has been ${!currentStatus ? 'activated' : 'deactivated'} successfully`
        );
        fetchUsers(); // Refresh the list
      } else {
        throw new Error('Failed to update user status');
      }
    } catch (error) {
      console.error('Error updating user status:', error);
      showErrorAlert('Error', 'Failed to update user status');
    }
  };

  const handleUserRoleChange = async (userId: string, newRole: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ role: newRole })
      });

      if (response.ok) {
        showSuccessAlert('Role Updated', `User role has been changed to ${newRole}`);
        fetchUsers(); // Refresh the list
        setShowUserModal(false);
      } else {
        throw new Error('Failed to update user role');
      }
    } catch (error) {
      console.error('Error updating user role:', error);
      showErrorAlert('Error', 'Failed to update user role');
    }
  };

  const handleCreateUser = async () => {
    try {
      // Validate required fields
      if (!newUser.name || !newUser.email || !newUser.password) {
        showErrorAlert('Validation Error', 'Please fill in all required fields');
        return;
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(newUser.email)) {
        showErrorAlert('Validation Error', 'Please enter a valid email address');
        return;
      }

      // Validate password length
      if (newUser.password.length < 6) {
        showErrorAlert('Validation Error', 'Password must be at least 6 characters long');
        return;
      }

      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newUser)
      });

      if (response.ok) {
        showSuccessAlert('User Created', `User ${newUser.name} has been created successfully`);
        fetchUsers(); // Refresh the list
        setShowCreateUserModal(false);
        // Reset form
        setNewUser({
          name: '',
          email: '',
          role: 'viewer',
          password: ''
        });
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create user');
      }
    } catch (error) {
      console.error('Error creating user:', error);
      showErrorAlert('Error', error.message || 'Failed to create user');
    }
  };

  const getRoleBadge = (role: string | undefined) => {
    const roleColors = {
      admin: `${themeClasses.badge.error} border border-error`,
      qa: `${themeClasses.badge.info} border border-info`,
      usda: `${themeClasses.badge.success} border border-success`,
      manager: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 border border-purple-300 dark:border-purple-700',
      inspector: `${themeClasses.badge.warning} border border-warning`,
      viewer: `${themeClasses.badge.neutral} border border-theme`
    };

    // Handle undefined/null role
    const safeRole = role || 'viewer';

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors ${
        roleColors[safeRole as keyof typeof roleColors] || roleColors.viewer
      }`}>
        {safeRole.toUpperCase()}
      </span>
    );
  };

  // Template Management Functions
  const fetchTemplates = async () => {
    try {
      setTemplateLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/sop-templates', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setTemplates(data.data || []);
        setFilteredTemplates(data.data || []);
      } else {
        throw new Error('Failed to fetch templates');
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
      showErrorAlert('Error', 'Failed to fetch templates');
    } finally {
      setTemplateLoading(false);
    }
  };

  const handleTemplateSearch = (searchTerm: string) => {
    setTemplateSearchTerm(searchTerm);
    filterTemplates(searchTerm, selectedCategory);
  };

  const handleCategoryFilter = (category: string) => {
    setSelectedCategory(category);
    filterTemplates(templateSearchTerm, category);
  };

  const filterTemplates = (searchTerm: string, category: string) => {
    let filtered = templates;

    if (category !== 'all') {
      filtered = filtered.filter(template => template.category === category);
    }

    if (searchTerm) {
      filtered = filtered.filter(template =>
        template.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        template.documentNumber.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredTemplates(filtered);
  };

  const handleTemplateStatusToggle = async (templateId: string, currentStatus: boolean) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/sop-templates/${templateId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ isActive: !currentStatus })
      });

      if (response.ok) {
        showSuccessAlert('Success', `Template ${!currentStatus ? 'activated' : 'deactivated'} successfully`);
        fetchTemplates(); // Refresh the list
      } else {
        throw new Error('Failed to update template status');
      }
    } catch (error) {
      console.error('Error updating template status:', error);
      showErrorAlert('Error', 'Failed to update template status');
    }
  };

  const handleCreateTemplate = async () => {
    try {
      // Validate required fields
      if (!newTemplate.title || !newTemplate.description || !newTemplate.documentNumber) {
        showErrorAlert('Validation Error', 'Please fill in all required fields');
        return;
      }

      const token = localStorage.getItem('token');
      const response = await fetch('/api/sop-templates', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...newTemplate,
          sections: newTemplate.sections.length > 0 ? newTemplate.sections : [
            {
              title: 'General Information',
              fields: [
                {
                  name: 'submitterName',
                  label: 'Submitter Name',
                  type: 'text',
                  required: true
                },
                {
                  name: 'submissionDate',
                  label: 'Submission Date',
                  type: 'date',
                  required: true
                }
              ]
            }
          ]
        })
      });

      if (response.ok) {
        showSuccessAlert('Success', 'Template created successfully');
        fetchTemplates(); // Refresh the list
        setShowCreateTemplateModal(false);
        // Reset form
        setNewTemplate({
          title: '',
          description: '',
          documentNumber: '',
          category: 'other',
          formType: 'standard',
          reviewFrequency: 'daily',
          sections: []
        });
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create template');
      }
    } catch (error) {
      console.error('Error creating template:', error);
      showErrorAlert('Error', error.message || 'Failed to create template');
    }
  };

  // New function to create template and open builder
  const handleCreateTemplateWithBuilder = async () => {
    try {
      // Validate required fields
      if (!newTemplate.title || !newTemplate.description || !newTemplate.documentNumber) {
        showErrorAlert('Validation Error', 'Please fill in all required fields');
        return;
      }

      const token = localStorage.getItem('token');
      const response = await fetch('/api/sop-templates', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...newTemplate,
          sections: [] // Start with empty sections for the builder
        })
      });

      if (response.ok) {
        const createdTemplate = await response.json();
        showSuccessAlert('Success', 'Template created successfully. Opening Template Builder...');
        fetchTemplates(); // Refresh the list
        setShowCreateTemplateModal(false);

        // Reset form
        setNewTemplate({
          title: '',
          description: '',
          documentNumber: '',
          category: 'other',
          formType: 'standard',
          reviewFrequency: 'daily',
          sections: []
        });

        // Open Template Builder with the new template
        setBuilderTemplate(createdTemplate);
        setShowTemplateBuilder(true);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create template');
      }
    } catch (error) {
      console.error('Error creating template:', error);
      showErrorAlert('Error', error.message || 'Failed to create template');
    }
  };

  // Quick create template and open builder (for direct workflow)
  const handleQuickCreateTemplate = () => {
    // Set default values for quick creation
    setNewTemplate({
      title: 'New SOP Template',
      description: 'A new SOP template ready for design using the Template Builder interface',
      documentNumber: `SOP-${Date.now()}`.toUpperCase(),
      category: 'other',
      formType: 'standard',
      reviewFrequency: 'daily',
      sections: []
    });
    setShowCreateTemplateModal(true);
  };

  const handleDeleteTemplate = async (templateId: string, templateTitle: string) => {
    if (!window.confirm(`Are you sure you want to delete the template "${templateTitle}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/sop-templates/${templateId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        showSuccessAlert('Success', 'Template deleted successfully');
        fetchTemplates(); // Refresh the list
      } else {
        throw new Error('Failed to delete template');
      }
    } catch (error) {
      console.error('Error deleting template:', error);
      showErrorAlert('Error', 'Failed to delete template');
    }
  };

  const getCategoryIcon = (category: string) => {
    const icons = {
      sanitation: 'fas fa-spray-can',
      haccp: 'fas fa-shield-alt',
      receiving: 'fas fa-truck-loading',
      processing: 'fas fa-cogs',
      packaging: 'fas fa-box',
      shipping: 'fas fa-shipping-fast',
      other: 'fas fa-file-alt'
    };
    return icons[category as keyof typeof icons] || icons.other;
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      sanitation: 'text-blue-600 bg-blue-100 dark:bg-blue-900 dark:text-blue-200',
      haccp: 'text-red-600 bg-red-100 dark:bg-red-900 dark:text-red-200',
      receiving: 'text-green-600 bg-green-100 dark:bg-green-900 dark:text-green-200',
      processing: 'text-purple-600 bg-purple-100 dark:bg-purple-900 dark:text-purple-200',
      packaging: 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900 dark:text-yellow-200',
      shipping: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-900 dark:text-indigo-200',
      other: 'text-gray-600 bg-gray-100 dark:bg-gray-900 dark:text-gray-200'
    };
    return colors[category as keyof typeof colors] || colors.other;
  };

  // Template Builder Functions
  const handleOpenTemplateBuilder = (template: any) => {
    setBuilderTemplate(template);
    setShowTemplateBuilder(true);
  };

  const handleSaveBuilderTemplate = async (updatedTemplate: any) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/sop-templates/${updatedTemplate._id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updatedTemplate)
      });

      if (response.ok) {
        showSuccessAlert('Success', 'Template updated successfully');
        fetchTemplates();
        setShowTemplateBuilder(false);
        setBuilderTemplate(null);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update template');
      }
    } catch (error) {
      console.error('Error updating template:', error);
      showErrorAlert('Error', error.message || 'Failed to update template');
    }
  };

  const handleCloseTemplateBuilder = () => {
    setShowTemplateBuilder(false);
    setBuilderTemplate(null);
  };

  const handleOpenFieldConfigurator = (field: any) => {
    setConfiguringField(field);
    setShowFieldConfigurator(true);
  };

  const handleSaveFieldConfiguration = (updatedField: any) => {
    // Update the field in the builder template
    if (builderTemplate) {
      const updatedTemplate = {
        ...builderTemplate,
        sections: builderTemplate.sections.map((section: any) => ({
          ...section,
          fields: section.fields.map((field: any) =>
            field._id === updatedField._id ? updatedField : field
          )
        }))
      };
      setBuilderTemplate(updatedTemplate);
    }
    setShowFieldConfigurator(false);
    setConfiguringField(null);
  };

  const handleCloseFieldConfigurator = () => {
    setShowFieldConfigurator(false);
    setConfiguringField(null);
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <i className={`fas fa-lock ${themeClasses.text.muted} text-4xl mb-4`}></i>
          <h3 className={`text-lg font-medium ${themeClasses.text.primary} mb-2`}>Access Denied</h3>
          <p className={themeClasses.text.secondary}>You don't have permission to access the admin panel.</p>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'fas fa-chart-line' },
    { id: 'users', label: 'User Management', icon: 'fas fa-users' },
    { id: 'templates', label: 'SOP Templates', icon: 'fas fa-file-alt' },
    { id: 'tenants', label: 'Tenant Management', icon: 'fas fa-building' },
    { id: 'locations', label: 'Location Management', icon: 'fas fa-map-marker-alt' },
    { id: 'system', label: 'Database Backup', icon: 'fas fa-database' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`${themeClasses.card.default} p-6`}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className={`text-2xl font-bold ${themeClasses.text.primary} flex items-center`}>
              <i className={`fas fa-shield-alt ${themeClasses.text.accent} mr-3`}></i>
              Admin Panel
            </h2>
            <p className={`${themeClasses.text.secondary} mt-1`}>System administration and management</p>
          </div>
          <div className="text-sm text-blue-600 bg-blue-50 px-3 py-2 rounded-lg">
            <i className="fas fa-crown mr-1"></i>
            Administrator Access
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className={themeClasses.card.default}>
        <div className={`border-b ${themeClasses.border.light}`}>
          <nav className="flex space-x-8 px-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center transition-all duration-200 ${
                  activeTab === tab.id
                    ? `${themeClasses.tab.active} border-accent`
                    : `${themeClasses.tab.inactive} hover:bg-theme-tertiary rounded-t-md px-3 -mx-2`
                }`}
              >
                <i className={`${tab.icon} mr-2`}></i>
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <h3 className={`text-lg font-medium ${themeClasses.tab.header}`}>System Overview</h3>
              
              {systemStats ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <i className="fas fa-users text-blue-600 text-2xl mr-3"></i>
                      <div>
                        <p className="text-sm font-medium text-blue-600">Total Users</p>
                        <p className="text-2xl font-bold text-blue-900">{systemStats.totalUsers}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <i className="fas fa-file-alt text-green-600 text-2xl mr-3"></i>
                      <div>
                        <p className="text-sm font-medium text-green-600">Total Submissions</p>
                        <p className="text-2xl font-bold text-green-900">{systemStats.totalSubmissions}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <i className="fas fa-clipboard-list text-purple-600 text-2xl mr-3"></i>
                      <div>
                        <p className="text-sm font-medium text-purple-600">SOP Templates</p>
                        <p className="text-2xl font-bold text-purple-900">{systemStats.totalTemplates}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <i className="fas fa-clock text-yellow-600 text-2xl mr-3"></i>
                      <div>
                        <p className="text-sm font-medium text-yellow-600">Pending Approvals</p>
                        <p className="text-2xl font-bold text-yellow-900">{systemStats.pendingApprovals}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-indigo-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <i className="fas fa-user-check text-indigo-600 text-2xl mr-3"></i>
                      <div>
                        <p className="text-sm font-medium text-indigo-600">Active Users</p>
                        <p className="text-2xl font-bold text-indigo-900">{systemStats.activeUsers}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className={`${themeClasses.bg.tertiary} p-4 rounded-lg border ${themeClasses.border.light}`}>
                    <div className="flex items-center">
                      <i className={`fas fa-server ${themeClasses.text.secondary} text-2xl mr-3`}></i>
                      <div>
                        <p className={`text-sm font-medium ${themeClasses.readability.label}`}>System Uptime</p>
                        <p className={`text-lg font-bold ${themeClasses.readability.heading}`}>{systemStats.systemUptime}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              )}
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className={`text-lg font-medium ${themeClasses.tab.header}`}>User Management</h3>
                <button
                  onClick={() => setShowCreateUserModal(true)}
                  className={`${themeClasses.button.primary} px-4 py-2 rounded-md text-sm font-medium transition-all duration-200`}
                >
                  <i className="fas fa-plus mr-2"></i>
                  Add User
                </button>
              </div>

              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className={`min-w-full divide-y ${themeClasses.border.light}`}>
                    <thead className={themeClasses.table.header}>
                      <tr>
                        <th className={`px-6 py-3 text-left text-xs font-medium ${themeClasses.readability.label} uppercase tracking-wider`}>
                          User
                        </th>
                        <th className={`px-6 py-3 text-left text-xs font-medium ${themeClasses.readability.label} uppercase tracking-wider`}>
                          Role
                        </th>
                        <th className={`px-6 py-3 text-left text-xs font-medium ${themeClasses.readability.label} uppercase tracking-wider`}>
                          Status
                        </th>
                        <th className={`px-6 py-3 text-left text-xs font-medium ${themeClasses.readability.label} uppercase tracking-wider`}>
                          Last Login
                        </th>
                        <th className={`px-6 py-3 text-left text-xs font-medium ${themeClasses.readability.label} uppercase tracking-wider`}>
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {users.map((user) => (
                        <tr key={user._id} className={themeClasses.table.row}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className={`h-10 w-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center ${themeClasses.text.inverse} font-bold`}>
                                {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                              </div>
                              <div className="ml-4">
                                <div className={`text-sm font-medium ${themeClasses.readability.body}`}>{user.name}</div>
                                <div className={`text-sm ${themeClasses.readability.caption}`}>{user.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getRoleBadge(user.role)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              user.isActive 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              <i className={`fas ${user.isActive ? 'fa-check-circle' : 'fa-times-circle'} mr-1`}></i>
                              {user.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className={`px-6 py-4 whitespace-nowrap text-sm ${themeClasses.readability.caption}`}>
                            {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                            <button
                              onClick={() => {
                                setSelectedUser(user);
                                setShowUserModal(true);
                              }}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              <i className="fas fa-edit mr-1"></i>
                              Edit
                            </button>
                            <button
                              onClick={() => {
                                setSelectedUser(user);
                                setShowPasswordResetModal(true);
                              }}
                              className="text-orange-600 hover:text-orange-900"
                              title="Reset Password"
                            >
                              <i className="fas fa-key mr-1"></i>
                              Reset Password
                            </button>
                            <button
                              onClick={() => handleUserStatusToggle(user._id, user.isActive)}
                              className={`${
                                user.isActive
                                  ? 'text-red-600 hover:text-red-900'
                                  : 'text-green-600 hover:text-green-900'
                              }`}
                            >
                              <i className={`fas ${user.isActive ? 'fa-ban' : 'fa-check'} mr-1`}></i>
                              {user.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Templates Tab */}
          {activeTab === 'templates' && (
            <div className="space-y-6">
              {/* Header with Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <h3 className={`text-lg font-medium ${themeClasses.tab.header} mb-4 sm:mb-0`}>SOP Template Management</h3>
                <button
                  onClick={() => setShowCreateTemplateModal(true)}
                  className={`${themeClasses.button.primary} px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 hover:scale-105`}
                >
                  <i className="fas fa-plus mr-2"></i>
                  Create Template
                </button>
              </div>

              {/* Search and Filter Controls */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <i className={`fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 ${themeClasses.text.muted}`}></i>
                    <input
                      type="text"
                      placeholder="Search templates by title or document number..."
                      value={templateSearchTerm}
                      onChange={(e) => handleTemplateSearch(e.target.value)}
                      className={`${themeClasses.input.base} pl-10 w-full`}
                    />
                  </div>
                </div>
                <div className="sm:w-48">
                  <select
                    value={selectedCategory}
                    onChange={(e) => handleCategoryFilter(e.target.value)}
                    className={themeClasses.input.base}
                  >
                    <option value="all">All Categories</option>
                    <option value="sanitation">Sanitation</option>
                    <option value="haccp">HACCP</option>
                    <option value="receiving">Receiving</option>
                    <option value="processing">Processing</option>
                    <option value="packaging">Packaging</option>
                    <option value="shipping">Shipping</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              {/* Templates Grid */}
              {templateLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className={`animate-spin rounded-full h-8 w-8 border-b-2 ${themeClasses.border.primary}`}></div>
                  <span className={`ml-3 ${themeClasses.text.secondary}`}>Loading templates...</span>
                </div>
              ) : filteredTemplates.length === 0 ? (
                <div className="text-center py-12">
                  <i className={`fas fa-file-alt ${themeClasses.text.secondary} text-4xl mb-4`}></i>
                  <h4 className={`text-lg font-medium mb-2 ${themeClasses.readability.heading}`}>
                    {templates.length === 0 ? 'No Templates Found' : 'No Matching Templates'}
                  </h4>
                  <p className={`mb-4 ${themeClasses.readability.description}`}>
                    {templates.length === 0
                      ? 'Create your first SOP template to get started'
                      : 'Try adjusting your search criteria or filters'
                    }
                  </p>
                  {templates.length === 0 && (
                    <button
                      onClick={() => setShowCreateTemplateModal(true)}
                      className={`${themeClasses.button.primary} px-4 py-2 rounded-md text-sm font-medium transition-all duration-200`}
                    >
                      <i className="fas fa-plus mr-2"></i>
                      Create First Template
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredTemplates.map((template) => (
                    <div
                      key={template._id}
                      className={`${themeClasses.card.base} ${themeClasses.card.hover} p-6 transition-all duration-200`}
                    >
                      {/* Template Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center">
                          <i className={`${getCategoryIcon(template.category)} ${getCategoryColor(template.category)} text-lg mr-3 p-2 rounded-lg`}></i>
                          <div>
                            <h4 className={`font-medium ${themeClasses.readability.heading} text-sm`}>
                              {template.title}
                            </h4>
                            <p className={`text-xs ${themeClasses.text.muted} mt-1`}>
                              {template.documentNumber} • v{template.version}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleTemplateStatusToggle(template._id, template.isActive)}
                            className={`p-1 rounded transition-colors ${
                              template.isActive
                                ? 'text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300'
                                : 'text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-400'
                            }`}
                            title={template.isActive ? 'Deactivate Template' : 'Activate Template'}
                          >
                            <i className={`fas ${template.isActive ? 'fa-toggle-on' : 'fa-toggle-off'} text-lg`}></i>
                          </button>
                        </div>
                      </div>

                      {/* Template Description */}
                      <p className={`${themeClasses.readability.description} text-sm mb-4 line-clamp-2`}>
                        {template.description}
                      </p>

                      {/* Template Metadata */}
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className={themeClasses.text.muted}>Category:</span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(template.category)}`}>
                            {template.category.charAt(0).toUpperCase() + template.category.slice(1)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className={themeClasses.text.muted}>Form Type:</span>
                          <span className={themeClasses.text.secondary}>
                            {template.formType?.charAt(0).toUpperCase() + template.formType?.slice(1)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className={themeClasses.text.muted}>Status:</span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            template.isActive
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                          }`}>
                            {template.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>

                      {/* Template Actions */}
                      <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleOpenTemplateBuilder(template)}
                            className="px-3 py-1 text-xs rounded bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-200 dark:hover:bg-blue-800 transition-all duration-200 hover:scale-105"
                            title="Build Template"
                          >
                            <i className="fas fa-hammer mr-1"></i>
                            Build
                          </button>
                          <button
                            onClick={() => {
                              setSelectedTemplate(template);
                              setShowEditTemplateModal(true);
                            }}
                            className={`${themeClasses.button.secondary} px-3 py-1 text-xs rounded transition-all duration-200 hover:scale-105`}
                            title="Edit Template"
                          >
                            <i className="fas fa-edit mr-1"></i>
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteTemplate(template._id, template.title)}
                            className="px-3 py-1 text-xs rounded bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900 dark:text-red-200 dark:hover:bg-red-800 transition-all duration-200 hover:scale-105"
                            title="Delete Template"
                          >
                            <i className="fas fa-trash mr-1"></i>
                            Delete
                          </button>
                        </div>
                        <div className="text-xs text-gray-500">
                          {template.sections?.length || 0} sections
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tenants Tab */}
          {activeTab === 'tenants' && (
            <TenantManagement />
          )}

          {/* Locations Tab */}
          {activeTab === 'locations' && (
            <LocationManagement />
          )}

          {/* System Tab - Now shows Database Backup */}
          {activeTab === 'system' && (
            <SOPDatabaseBackup user={user} />
          )}
        </div>
      </div>

      {/* User Edit Modal */}
      {showUserModal && selectedUser && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md ${themeClasses.bg.card} ${themeClasses.border.default}`}>
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className={`text-lg font-medium ${themeClasses.readability.heading}`}>Edit User</h3>
                <button
                  onClick={() => setShowUserModal(false)}
                  className={`${themeClasses.text.secondary} hover:${themeClasses.text.primary} transition-colors`}
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>Name</label>
                  <input
                    type="text"
                    value={selectedUser.name}
                    disabled
                    className={`block w-full px-3 py-2 form-input-theme rounded-md ${themeClasses.bg.tertiary}`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>Email</label>
                  <input
                    type="email"
                    value={selectedUser.email}
                    disabled
                    className={`block w-full px-3 py-2 form-input-theme rounded-md ${themeClasses.bg.tertiary}`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>Role</label>
                  <select
                    value={selectedUser.role || 'viewer'}
                    onChange={(e) => setSelectedUser({ ...selectedUser, role: e.target.value })}
                    className="block w-full px-3 py-2 form-input-theme rounded-md"
                  >
                    <option value="admin">Admin</option>
                    <option value="qa">QA</option>
                    <option value="usda">USDA</option>
                    <option value="manager">Manager</option>
                    <option value="inspector">Inspector</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowUserModal(false)}
                  className={`px-4 py-2 ${themeClasses.button.secondary} rounded-md text-sm font-medium transition-all duration-200`}
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleUserRoleChange(selectedUser._id, selectedUser.role)}
                  className={`px-4 py-2 ${themeClasses.button.primary} rounded-md text-sm font-medium transition-all duration-200`}
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {showCreateUserModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md ${themeClasses.bg.card} ${themeClasses.border.default}`}>
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className={`text-lg font-medium ${themeClasses.readability.heading}`}>Create New User</h3>
                <button
                  onClick={() => {
                    setShowCreateUserModal(false);
                    setNewUser({ name: '', email: '', role: 'viewer', password: '' });
                  }}
                  className={`${themeClasses.text.secondary} hover:${themeClasses.text.primary} transition-colors`}
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newUser.name}
                    onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                    className="block w-full px-3 py-2 form-input-theme rounded-md"
                    placeholder="Enter full name"
                    required
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    className="block w-full px-3 py-2 form-input-theme rounded-md"
                    placeholder="Enter email address"
                    required
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                    Password <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    className="block w-full px-3 py-2 form-input-theme rounded-md"
                    placeholder="Enter password (min 6 characters)"
                    required
                    minLength={6}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>Role</label>
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                    className="block w-full px-3 py-2 form-input-theme rounded-md"
                  >
                    <option value="viewer">Viewer</option>
                    <option value="inspector">Inspector</option>
                    <option value="manager">Manager</option>
                    <option value="qa">QA</option>
                    <option value="usda">USDA</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowCreateUserModal(false);
                    setNewUser({ name: '', email: '', role: 'viewer', password: '' });
                  }}
                  className={`px-4 py-2 ${themeClasses.button.secondary} rounded-md text-sm font-medium transition-all duration-200`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateUser}
                  className={`px-4 py-2 ${themeClasses.button.primary} rounded-md text-sm font-medium transition-all duration-200`}
                >
                  <i className="fas fa-user-plus mr-2"></i>
                  Create User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Template Modal */}
      {showCreateTemplateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-10 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md ${themeClasses.bg.card} ${themeClasses.border.default}`}>
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className={`text-lg font-medium ${themeClasses.readability.heading}`}>Create New SOP Template</h3>
                <button
                  onClick={() => {
                    setShowCreateTemplateModal(false);
                    setNewTemplate({
                      title: '',
                      description: '',
                      documentNumber: '',
                      category: 'other',
                      formType: 'standard',
                      reviewFrequency: 'daily',
                      sections: []
                    });
                  }}
                  className={`${themeClasses.text.secondary} hover:${themeClasses.text.primary} transition-colors`}
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Template Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newTemplate.title}
                      onChange={(e) => setNewTemplate({ ...newTemplate, title: e.target.value })}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                      placeholder="Enter template title"
                      required
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Document Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newTemplate.documentNumber}
                      onChange={(e) => setNewTemplate({ ...newTemplate, documentNumber: e.target.value.toUpperCase() })}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                      placeholder="SOP-XXX-001"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                    Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={newTemplate.description}
                    onChange={(e) => setNewTemplate({ ...newTemplate, description: e.target.value })}
                    className="block w-full px-3 py-2 form-input-theme rounded-md"
                    rows={3}
                    placeholder="Describe the purpose and scope of this SOP template"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Category
                    </label>
                    <select
                      value={newTemplate.category}
                      onChange={(e) => setNewTemplate({ ...newTemplate, category: e.target.value })}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                    >
                      <option value="sanitation">Sanitation</option>
                      <option value="haccp">HACCP</option>
                      <option value="receiving">Receiving</option>
                      <option value="processing">Processing</option>
                      <option value="packaging">Packaging</option>
                      <option value="shipping">Shipping</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Form Type
                    </label>
                    <select
                      value={newTemplate.formType}
                      onChange={(e) => setNewTemplate({ ...newTemplate, formType: e.target.value })}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                    >
                      <option value="standard">Standard</option>
                      <option value="table">Table</option>
                      <option value="grid">Grid</option>
                      <option value="dynamic">Dynamic</option>
                      <option value="complex">Complex</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Review Frequency
                    </label>
                    <select
                      value={newTemplate.reviewFrequency}
                      onChange={(e) => setNewTemplate({ ...newTemplate, reviewFrequency: e.target.value })}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="annually">Annually</option>
                      <option value="as-needed">As Needed</option>
                    </select>
                  </div>
                </div>

                <div className={`p-4 rounded-md ${themeClasses.bg.secondary} border-l-4 border-blue-500`}>
                  <div className="flex">
                    <i className="fas fa-info-circle text-blue-500 mt-0.5 mr-3"></i>
                    <div>
                      <h4 className={`text-sm font-medium ${themeClasses.text.primary} mb-1`}>Template Structure</h4>
                      <p className={`text-sm ${themeClasses.text.secondary}`}>
                        A basic template structure with common fields will be created automatically.
                        You can customize the form fields and sections after creation using the template editor.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center mt-6">
                <button
                  onClick={() => {
                    setShowCreateTemplateModal(false);
                    setNewTemplate({
                      title: '',
                      description: '',
                      documentNumber: '',
                      category: 'other',
                      formType: 'standard',
                      reviewFrequency: 'daily',
                      sections: []
                    });
                  }}
                  className={`px-4 py-2 ${themeClasses.button.secondary} rounded-md text-sm font-medium transition-all duration-200`}
                >
                  Cancel
                </button>

                <div className="flex space-x-3">
                  <button
                    onClick={handleCreateTemplate}
                    className={`px-4 py-2 ${themeClasses.button.secondary} rounded-md text-sm font-medium transition-all duration-200`}
                  >
                    <i className="fas fa-file-plus mr-2"></i>
                    Create Basic Template
                  </button>
                  <button
                    onClick={handleCreateTemplateWithBuilder}
                    className={`px-4 py-2 ${themeClasses.button.primary} rounded-md text-sm font-medium transition-all duration-200`}
                  >
                    <i className="fas fa-hammer mr-2"></i>
                    Create & Design Template
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Template Modal */}
      {showEditTemplateModal && selectedTemplate && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className={`relative top-10 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md ${themeClasses.bg.card} ${themeClasses.border.default}`}>
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className={`text-lg font-medium ${themeClasses.readability.heading}`}>Edit Template: {selectedTemplate.title}</h3>
                <button
                  onClick={() => {
                    setShowEditTemplateModal(false);
                    setSelectedTemplate(null);
                  }}
                  className={`${themeClasses.text.secondary} hover:${themeClasses.text.primary} transition-colors`}
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Template Title
                    </label>
                    <input
                      type="text"
                      value={selectedTemplate.title}
                      onChange={(e) => setSelectedTemplate({ ...selectedTemplate, title: e.target.value })}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                      placeholder="Enter template title"
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Document Number
                    </label>
                    <input
                      type="text"
                      value={selectedTemplate.documentNumber}
                      className="block w-full px-3 py-2 form-input-theme rounded-md bg-gray-100 dark:bg-gray-800"
                      disabled
                      title="Document number cannot be changed"
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                    Description
                  </label>
                  <textarea
                    value={selectedTemplate.description}
                    onChange={(e) => setSelectedTemplate({ ...selectedTemplate, description: e.target.value })}
                    className="block w-full px-3 py-2 form-input-theme rounded-md"
                    rows={3}
                    placeholder="Describe the purpose and scope of this SOP template"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Category
                    </label>
                    <select
                      value={selectedTemplate.category}
                      onChange={(e) => setSelectedTemplate({ ...selectedTemplate, category: e.target.value })}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                    >
                      <option value="sanitation">Sanitation</option>
                      <option value="haccp">HACCP</option>
                      <option value="receiving">Receiving</option>
                      <option value="processing">Processing</option>
                      <option value="packaging">Packaging</option>
                      <option value="shipping">Shipping</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Form Type
                    </label>
                    <select
                      value={selectedTemplate.formType}
                      onChange={(e) => setSelectedTemplate({ ...selectedTemplate, formType: e.target.value })}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                    >
                      <option value="standard">Standard</option>
                      <option value="table">Table</option>
                      <option value="grid">Grid</option>
                      <option value="dynamic">Dynamic</option>
                      <option value="complex">Complex</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Review Frequency
                    </label>
                    <select
                      value={selectedTemplate.reviewFrequency}
                      onChange={(e) => setSelectedTemplate({ ...selectedTemplate, reviewFrequency: e.target.value })}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="annually">Annually</option>
                      <option value="as-needed">As Needed</option>
                    </select>
                  </div>
                </div>

                <div className={`p-4 rounded-md ${themeClasses.bg.secondary} border-l-4 border-yellow-500`}>
                  <div className="flex">
                    <i className="fas fa-exclamation-triangle text-yellow-500 mt-0.5 mr-3"></i>
                    <div>
                      <h4 className={`text-sm font-medium ${themeClasses.text.primary} mb-1`}>Version Control</h4>
                      <p className={`text-sm ${themeClasses.text.secondary}`}>
                        Editing this template will create a new version (v{selectedTemplate.version + 1}) and deactivate the current version.
                        This ensures data integrity for existing submissions.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowEditTemplateModal(false);
                    setSelectedTemplate(null);
                  }}
                  className={`px-4 py-2 ${themeClasses.button.secondary} rounded-md text-sm font-medium transition-all duration-200`}
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    try {
                      const token = localStorage.getItem('token');
                      const response = await fetch(`/api/sop-templates/${selectedTemplate._id}`, {
                        method: 'PUT',
                        headers: {
                          'Authorization': `Bearer ${token}`,
                          'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                          title: selectedTemplate.title,
                          description: selectedTemplate.description,
                          category: selectedTemplate.category,
                          formType: selectedTemplate.formType,
                          reviewFrequency: selectedTemplate.reviewFrequency
                        })
                      });

                      if (response.ok) {
                        showSuccessAlert('Success', 'Template updated successfully');
                        fetchTemplates();
                        setShowEditTemplateModal(false);
                        setSelectedTemplate(null);
                      } else {
                        const errorData = await response.json();
                        throw new Error(errorData.message || 'Failed to update template');
                      }
                    } catch (error) {
                      console.error('Error updating template:', error);
                      showErrorAlert('Error', error.message || 'Failed to update template');
                    }
                  }}
                  className={`px-4 py-2 ${themeClasses.button.primary} rounded-md text-sm font-medium transition-all duration-200`}
                >
                  <i className="fas fa-save mr-2"></i>
                  Update Template
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Password Reset Modal */}
      <AdminPasswordResetModal
        isOpen={showPasswordResetModal}
        onClose={() => setShowPasswordResetModal(false)}
        user={selectedUser}
        onPasswordReset={() => {
          // Optionally refresh user list or show additional confirmation
          fetchUsers();
        }}
      />

      {/* Template Builder Modal */}
      {showTemplateBuilder && builderTemplate && (
        <TemplateBuilder
          template={builderTemplate}
          onSave={handleSaveBuilderTemplate}
          onClose={handleCloseTemplateBuilder}
        />
      )}

      {/* Field Configurator Modal */}
      {showFieldConfigurator && configuringField && (
        <FieldConfigurator
          field={configuringField}
          onUpdate={handleSaveFieldConfiguration}
          onClose={handleCloseFieldConfigurator}
        />
      )}
    </div>
  );
};

export default AdminPanel;
