import React, { useState } from 'react';
import { showSuccessAlert, showErrorAlert, showWarningAlert } from '../AlertManager';
import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';

interface User {
  _id: string;
  name: string;
  email: string;
  role?: string;
  legacyRole?: string;
  tenant: string;
}

interface SOPDatabaseBackupProps {
  user: User;
}

interface BackupOptions {
  // Core Operational Data (Critical)
  sopSubmissions: boolean;
  sopTemplates: boolean;
  formFieldDefinitions: boolean;
  fileAttachments: boolean;

  // Compliance & Audit Data (Critical)
  auditLogs: boolean;
  complianceRules: boolean;

  // User & Security Data (Important)
  userData: boolean;
  userSettings: boolean;
  rbacRoles: boolean;

  // System & Configuration (Important)
  systemConfiguration: boolean;
  tenantData: boolean;
  locationData: boolean;

  // Communication & Workflow (Important)
  notifications: boolean;
  emailTemplates: boolean;
  conversations: boolean;

  // Analytics & Performance (Optional)
  dashboardMetrics: boolean;
}

type ExportFormat = 'json' | 'csv' | 'excel';

const SOPDatabaseBackup: React.FC<SOPDatabaseBackupProps> = ({ user }) => {
  const [backupOptions, setBackupOptions] = useState<BackupOptions>({
    // Core Operational Data (Critical) - Default ON
    sopSubmissions: true,
    sopTemplates: true,
    formFieldDefinitions: true,
    fileAttachments: true,

    // Compliance & Audit Data (Critical) - Default ON
    auditLogs: true,
    complianceRules: true,

    // User & Security Data (Important) - Sensitive, default OFF for userData
    userData: false, // Sensitive data - default off
    userSettings: true,
    rbacRoles: true,

    // System & Configuration (Important) - Default ON
    systemConfiguration: true,
    tenantData: true,
    locationData: true,

    // Communication & Workflow (Important) - Default ON
    notifications: true,
    emailTemplates: true,
    conversations: false, // May contain sensitive info

    // Analytics & Performance (Optional) - Default OFF
    dashboardMetrics: false
  });
  const [exportFormat, setExportFormat] = useState<ExportFormat>('json');
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [lastBackupDate, setLastBackupDate] = useState<string | null>(
    localStorage.getItem('lastSOPBackupDate')
  );

  const handleOptionChange = (option: keyof BackupOptions) => {
    setBackupOptions(prev => ({
      ...prev,
      [option]: !prev[option]
    }));
  };

  const generateBackupData = async () => {
    const backupData: any = {
      metadata: {
        backupDate: new Date().toISOString(),
        backupBy: user.name,
        backupVersion: '1.0.0',
        systemVersion: 'SalixSOP v2.1.0',
        systemType: 'Standard Operating Procedures Management'
      },
      data: {}
    };

    console.log('🔄 Starting backup data generation...');
    console.log('📋 Selected options:', Object.entries(backupOptions).filter(([_, selected]) => selected).map(([key]) => key));

    try {
      if (backupOptions.sopSubmissions) {
        console.log('📄 Fetching SOP submissions...');
        const submissions = await fetchSOPSubmissions();
        backupData.data.sopSubmissions = submissions;
        console.log(`✅ SOP submissions: ${submissions?.sopSubmissions?.length || 0} items`);
      }

      if (backupOptions.sopTemplates) {
        console.log('📋 Fetching SOP templates...');
        const templates = await fetchSOPTemplates();
        backupData.data.sopTemplates = templates;
        console.log(`✅ SOP templates: ${templates?.sopTemplates?.length || 0} items`);
      }

      if (backupOptions.userData) {
        console.log('👥 Fetching user data...');
        const users = await fetchUserData();
        backupData.data.userData = users;
        console.log(`✅ User data: ${users?.users?.length || 0} items`);
      }

      if (backupOptions.systemConfiguration) {
        console.log('⚙️ Fetching system configuration...');
        const config = await fetchSystemConfiguration();
        backupData.data.systemConfiguration = config;
        console.log(`✅ System configuration: ${Object.keys(config || {}).length} items`);
      }

      if (backupOptions.tenantData) {
        console.log('🏢 Fetching tenant data...');
        const tenants = await fetchTenantData();
        backupData.data.tenantData = tenants;
        console.log(`✅ Tenant data: ${tenants?.tenants?.length || 0} items`);
      }

      if (backupOptions.locationData) {
        console.log('📍 Fetching location data...');
        const locations = await fetchLocationData();
        backupData.data.locationData = locations;
        console.log(`✅ Location data: ${locations?.locations?.length || 0} items`);
      }

      // New data types
      if (backupOptions.formFieldDefinitions) {
        console.log('📝 Fetching form field definitions...');
        const formFields = await fetchFormFieldDefinitions();
        backupData.data.formFieldDefinitions = formFields;
        console.log(`✅ Form field definitions: ${formFields?.formFieldDefinitions?.length || 0} items`);
      }

      if (backupOptions.fileAttachments) {
        console.log('📎 Fetching file attachments...');
        const files = await fetchFileAttachments();
        backupData.data.fileAttachments = files;
        console.log(`✅ File attachments: ${files?.fileAttachments?.length || 0} items`);
      }

      if (backupOptions.auditLogs) {
        console.log('📊 Fetching audit logs...');
        const auditLogs = await fetchAuditLogs();
        backupData.data.auditLogs = auditLogs;
        console.log(`✅ Audit logs: ${auditLogs?.auditLogs?.length || 0} items`);
      }

      if (backupOptions.complianceRules) {
        console.log('📜 Fetching compliance rules...');
        const complianceRules = await fetchComplianceRules();
        backupData.data.complianceRules = complianceRules;
        console.log(`✅ Compliance rules: ${complianceRules?.complianceRules?.length || 0} items`);
      }

      if (backupOptions.userSettings) {
        console.log('⚙️ Fetching user settings...');
        const userSettings = await fetchUserSettings();
        backupData.data.userSettings = userSettings;
        console.log(`✅ User settings: ${userSettings?.userSettings?.length || 0} items`);
      }

      if (backupOptions.rbacRoles) {
        console.log('🔐 Fetching RBAC roles...');
        const rbacRoles = await fetchRBACRoles();
        backupData.data.rbacRoles = rbacRoles;
        console.log(`✅ RBAC roles: ${rbacRoles?.rbacRoles?.length || 0} items`);
      }

      if (backupOptions.notifications) {
        console.log('🔔 Fetching notifications...');
        const notifications = await fetchNotifications();
        backupData.data.notifications = notifications;
        console.log(`✅ Notifications: ${notifications?.notifications?.length || 0} items`);
      }

      if (backupOptions.emailTemplates) {
        console.log('📧 Fetching email templates...');
        const emailTemplates = await fetchEmailTemplates();
        backupData.data.emailTemplates = emailTemplates;
        console.log(`✅ Email templates: ${emailTemplates?.emailTemplates?.length || 0} items`);
      }

      if (backupOptions.conversations) {
        console.log('💬 Fetching conversations...');
        const conversations = await fetchConversations();
        backupData.data.conversations = conversations;
        console.log(`✅ Conversations: ${conversations?.conversations?.length || 0} items`);
      }

      if (backupOptions.dashboardMetrics) {
        console.log('📈 Fetching dashboard metrics...');
        const dashboardMetrics = await fetchDashboardMetrics();
        backupData.data.dashboardMetrics = dashboardMetrics;
        console.log(`✅ Dashboard metrics: ${Object.keys(dashboardMetrics || {}).length} items`);
      }

      console.log('🎉 Backup data generation complete!');
      console.log('📊 Total data categories:', Object.keys(backupData.data).length);
      return backupData;
    } catch (error) {
      console.error('❌ Error generating backup data:', error);
      throw new Error('Failed to generate backup data');
    }
  };

  // API functions to fetch actual data
  const fetchSOPSubmissions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/sop-submissions', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch SOP submissions data');
      }

      const result = await response.json();
      console.log('📄 SOP Submissions API response:', result);
      return result.data; // Return the nested data object
    } catch (error) {
      console.error('Error fetching SOP submissions:', error);
      throw error;
    }
  };

  const fetchSOPTemplates = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/sop-templates', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch SOP templates data');
      }

      const result = await response.json();
      console.log('📋 SOP Templates API response:', result);
      return result.data; // Return the nested data object
    } catch (error) {
      console.error('Error fetching SOP templates:', error);
      throw error;
    }
  };

  const fetchUserData = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/user-data', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch user data');
      }

      const result = await response.json();
      console.log('👥 User Data API response:', result);
      return result.data; // Return the nested data object
    } catch (error) {
      console.error('Error fetching user data:', error);
      throw error;
    }
  };

  const fetchSystemConfiguration = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/system-configuration', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch system configuration');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching system configuration:', error);
      throw error;
    }
  };

  const fetchTenantData = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/tenant-data', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch tenant data');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching tenant data:', error);
      throw error;
    }
  };

  const fetchLocationData = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/location-data', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch location data');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching location data:', error);
      throw error;
    }
  };

  // New fetch functions for additional data types
  const fetchFormFieldDefinitions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/form-field-definitions', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch form field definitions');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching form field definitions:', error);
      throw error;
    }
  };

  const fetchFileAttachments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/file-attachments', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch file attachments');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching file attachments:', error);
      throw error;
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/audit-logs', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch audit logs');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      throw error;
    }
  };

  const fetchComplianceRules = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/compliance-rules', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch compliance rules');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching compliance rules:', error);
      throw error;
    }
  };

  const fetchUserSettings = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/user-settings', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch user settings');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching user settings:', error);
      throw error;
    }
  };

  const fetchRBACRoles = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/rbac-roles', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch RBAC roles');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching RBAC roles:', error);
      throw error;
    }
  };

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/notifications', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch notifications');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error;
    }
  };

  const fetchEmailTemplates = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/email-templates', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch email templates');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching email templates:', error);
      throw error;
    }
  };

  const fetchConversations = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/conversations', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch conversations');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching conversations:', error);
      throw error;
    }
  };

  const fetchDashboardMetrics = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/backup/dashboard-metrics', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch dashboard metrics');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error fetching dashboard metrics:', error);
      throw error;
    }
  };

  const downloadBackup = (data: any, filename: string) => {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const convertToCSV = (data: any[]): string => {
    if (!data || data.length === 0) return '';

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row =>
        headers.map(header => {
          const value = row[header];
          if (typeof value === 'object' && value !== null) {
            return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
          }
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value || '';
        }).join(',')
      )
    ].join('\n');

    return csvContent;
  };

  const downloadCSV = (data: any, filename: string) => {
    let csvContent = '';

    // Add metadata header
    csvContent += `Backup Date,${data.metadata.backupDate}\n`;
    csvContent += `Backup By,${data.metadata.backupBy}\n`;
    csvContent += `System Version,${data.metadata.systemVersion}\n\n`;

    // Process each data section
    Object.keys(data.data).forEach(section => {
      csvContent += `\n=== ${section.toUpperCase()} ===\n`;

      const sectionData = data.data[section];
      if (Array.isArray(sectionData)) {
        csvContent += convertToCSV(sectionData);
      } else if (typeof sectionData === 'object') {
        const flatData = Object.keys(sectionData).map(key => ({
          Property: key,
          Value: typeof sectionData[key] === 'object' ? JSON.stringify(sectionData[key]) : sectionData[key]
        }));
        csvContent += convertToCSV(flatData);
      }
      csvContent += '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadExcel = async (data: any, filename: string) => {
    try {
      showWarningAlert('Creating beautiful Excel file with premium styling...');

      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Salix SOP Management System';
      workbook.lastModifiedBy = 'System Administrator';
      workbook.created = new Date();
      workbook.modified = new Date();

      // Define beautiful color palette
      const colors = {
        primary: 'FF2563EB',      // Blue
        secondary: 'FF7C3AED',    // Purple
        success: 'FF059669',      // Green
        warning: 'FFF59E0B',      // Amber
        danger: 'FFDC2626',       // Red
        info: 'FF0EA5E9',         // Sky
        light: 'FFF8FAFC',        // Slate 50
        medium: 'FFE2E8F0',       // Slate 200
        dark: 'FF1E293B',         // Slate 800
        white: 'FFFFFFFF'
      };

      // Define category emojis and colors at function scope
      const categoryEmojis: { [key: string]: string } = {
        sopSubmissions: '📄',
        sopTemplates: '📋',
        userData: '👥',
        systemConfiguration: '⚙️',
        tenantData: '🏢',
        locationData: '📍',
        formFieldDefinitions: '📝',
        fileAttachments: '📎',
        auditLogs: '📊',
        complianceRules: '📜',
        userSettings: '🔧',
        rbacRoles: '🔐',
        notifications: '🔔',
        emailTemplates: '📧',
        conversations: '💬',
        dashboardMetrics: '📈'
      };

      const categoryColors: { [key: string]: string } = {
        sopSubmissions: colors.danger,
        sopTemplates: colors.danger,
        formFieldDefinitions: colors.danger,
        fileAttachments: colors.danger,
        auditLogs: colors.danger,
        complianceRules: colors.danger,
        userData: colors.warning,
        userSettings: colors.warning,
        rbacRoles: colors.warning,
        systemConfiguration: colors.warning,
        tenantData: colors.warning,
        locationData: colors.warning,
        notifications: colors.warning,
        emailTemplates: colors.warning,
        conversations: colors.warning,
        dashboardMetrics: colors.success
      };

      // Create stunning cover sheet
      const coverSheet = workbook.addWorksheet('🏢 Executive Summary', {
        pageSetup: { paperSize: 9, orientation: 'portrait', margins: { left: 0.5, right: 0.5, top: 0.5, bottom: 0.5 } }
      });

      // Set column widths for better layout
      coverSheet.columns = [
        { width: 15 }, { width: 20 }, { width: 20 }, { width: 20 }, { width: 15 }, { width: 15 }
      ];

      // Main title with gradient background
      coverSheet.mergeCells('A1:F6');
      const titleCell = coverSheet.getCell('A1');
      titleCell.value = '🏢 SALIX SOP MANAGEMENT\nDATABASE BACKUP REPORT\n\n📊 COMPREHENSIVE DATA EXPORT';
      titleCell.style = {
        font: { name: 'Segoe UI', size: 22, bold: true, color: { argb: colors.white } },
        alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
        fill: {
          type: 'gradient', gradient: 'angle', degree: 135,
          stops: [
            { position: 0, color: { argb: colors.primary } },
            { position: 0.5, color: { argb: colors.secondary } },
            { position: 1, color: { argb: colors.success } }
          ]
        },
        border: {
          top: { style: 'thick', color: { argb: colors.dark } },
          left: { style: 'thick', color: { argb: colors.dark } },
          bottom: { style: 'thick', color: { argb: colors.dark } },
          right: { style: 'thick', color: { argb: colors.dark } }
        }
      };

      // Backup metadata section with beautiful styling
      coverSheet.mergeCells('A8:F8');
      const metaHeaderCell = coverSheet.getCell('A8');
      metaHeaderCell.value = '📋 BACKUP INFORMATION';
      metaHeaderCell.style = {
        font: { name: 'Segoe UI', size: 16, bold: true, color: { argb: colors.dark } },
        alignment: { horizontal: 'center', vertical: 'middle' },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.medium } },
        border: {
          top: { style: 'medium', color: { argb: colors.primary } },
          bottom: { style: 'medium', color: { argb: colors.primary } }
        }
      };

      // Metadata with icons and styling
      const metadataItems = [
        { icon: '📅', label: 'Backup Date', value: new Date(data.metadata?.backupDate || new Date()).toLocaleString() },
        { icon: '👤', label: 'Created By', value: data.metadata?.backupBy || 'System Administrator' },
        { icon: '🔧', label: 'System Version', value: data.metadata?.systemVersion || 'SalixSOP v2.1.0' },
        { icon: '📊', label: 'Data Categories', value: `${Object.keys(data.data || {}).length} categories included` },
        { icon: '🏢', label: 'Organization', value: 'Salix SOP Management' },
        { icon: '🔒', label: 'Security Level', value: 'Enterprise Grade' }
      ];

      metadataItems.forEach((item, index) => {
        const row = 10 + index;

        // Icon cell
        coverSheet.getCell(row, 1).value = item.icon;
        coverSheet.getCell(row, 1).style = {
          font: { size: 14 },
          alignment: { horizontal: 'center', vertical: 'middle' },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } }
        };

        // Label cell
        coverSheet.getCell(row, 2).value = item.label;
        coverSheet.getCell(row, 2).style = {
          font: { name: 'Segoe UI', size: 11, bold: true, color: { argb: colors.dark } },
          alignment: { horizontal: 'left', vertical: 'middle' },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } }
        };

        // Value cell
        coverSheet.mergeCells(`C${row}:F${row}`);
        coverSheet.getCell(row, 3).value = item.value;
        coverSheet.getCell(row, 3).style = {
          font: { name: 'Segoe UI', size: 11, color: { argb: colors.dark } },
          alignment: { horizontal: 'left', vertical: 'middle' },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.white } },
          border: {
            left: { style: 'thin', color: { argb: colors.medium } },
            right: { style: 'thin', color: { argb: colors.medium } }
          }
        };
      });

      // Create beautiful data sheets for each category
      console.log('📊 Creating stunning Excel sheets for data:', Object.keys(data.data || {}));

      if (data.data) {
        Object.entries(data.data).forEach(([category, categoryData]: [string, any], index) => {
          console.log(`📋 Processing category: ${category}`, categoryData);

          if (categoryData && (Array.isArray(categoryData) ? categoryData.length > 0 : Object.keys(categoryData).length > 0)) {
            // Create beautiful sheet name with emoji
            const emoji = categoryEmojis[category] || '📊';
            const sheetName = `${emoji} ${category.replace(/([A-Z])/g, ' $1').trim()}`;
            const worksheet = workbook.addWorksheet(sheetName);
            console.log(`✅ Created beautiful worksheet: ${sheetName}`);

            // Set column widths for better readability
            worksheet.columns = Array(10).fill(0).map(() => ({ width: 18 }));

            // Initialize variables for data processing
            let dataArray: any[] = [];
            let metadataRow = 3;

            // Get category color
            const categoryColor = categoryColors[category] || colors.info;

            // Stunning category header with gradient
            worksheet.mergeCells('A1:J3');
            const headerCell = worksheet.getCell('A1');
            headerCell.value = `${emoji} ${category.toUpperCase().replace(/([A-Z])/g, ' $1').trim()}\n\n📊 DATA EXPORT SHEET`;
            headerCell.style = {
              font: { name: 'Segoe UI', size: 18, bold: true, color: { argb: colors.white } },
              alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
              fill: {
                type: 'gradient', gradient: 'angle', degree: 45,
                stops: [
                  { position: 0, color: { argb: categoryColor } },
                  { position: 1, color: { argb: colors.primary } }
                ]
              },
              border: {
                top: { style: 'thick', color: { argb: colors.dark } },
                left: { style: 'thick', color: { argb: colors.dark } },
                bottom: { style: 'thick', color: { argb: colors.dark } },
                right: { style: 'thick', color: { argb: colors.dark } }
              }
            };

            // Add data
            if (Array.isArray(categoryData)) {
              console.log(`📊 Processing array data with ${categoryData.length} items`);
              dataArray = categoryData;
              if (categoryData.length > 0) {
                // Add headers
                const headers = Object.keys(categoryData[0]);
                console.log(`📝 Headers:`, headers);
                headers.forEach((header, index) => {
                  const cell = worksheet.getCell(3, index + 1);
                  cell.value = header.toUpperCase();
                  cell.style = {
                    font: { bold: true },
                    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E7EB' } }
                  };
                });

                // Add data rows
                categoryData.forEach((item, rowIndex) => {
                  headers.forEach((header, colIndex) => {
                    const cell = worksheet.getCell(rowIndex + 4, colIndex + 1);
                    cell.value = item[header];
                  });
                });
              }
            } else if (typeof categoryData === 'object') {
              console.log(`📊 Processing object data with keys:`, Object.keys(categoryData));

              // Check for different data structures from API

              // Look for common data array patterns
              if (categoryData.submissions && Array.isArray(categoryData.submissions)) {
                dataArray = categoryData.submissions;
                console.log(`📊 Found submissions array with ${dataArray.length} items`);
              } else if (categoryData.templates && Array.isArray(categoryData.templates)) {
                dataArray = categoryData.templates;
                console.log(`📊 Found templates array with ${dataArray.length} items`);
              } else if (categoryData.users && Array.isArray(categoryData.users)) {
                dataArray = categoryData.users;
                console.log(`📊 Found users array with ${dataArray.length} items`);
              } else if (categoryData.locations && Array.isArray(categoryData.locations)) {
                dataArray = categoryData.locations;
                console.log(`📊 Found locations array with ${dataArray.length} items`);
              } else if (categoryData.notifications && Array.isArray(categoryData.notifications)) {
                dataArray = categoryData.notifications;
                console.log(`📊 Found notifications array with ${dataArray.length} items`);
              } else if (categoryData.auditLogs && Array.isArray(categoryData.auditLogs)) {
                dataArray = categoryData.auditLogs;
                console.log(`📊 Found audit logs array with ${dataArray.length} items`);
              } else if (categoryData.data && Array.isArray(categoryData.data)) {
                dataArray = categoryData.data;
                console.log(`📊 Found nested data array with ${dataArray.length} items`);
              }

              // Add beautiful metadata section
              worksheet.mergeCells('A5:J5');
              const metaHeaderCell = worksheet.getCell('A5');
              metaHeaderCell.value = '📊 SUMMARY STATISTICS';
              metaHeaderCell.style = {
                font: { name: 'Segoe UI', size: 14, bold: true, color: { argb: colors.dark } },
                alignment: { horizontal: 'center', vertical: 'middle' },
                fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.medium } },
                border: {
                  top: { style: 'medium', color: { argb: categoryColor } },
                  bottom: { style: 'medium', color: { argb: categoryColor } }
                }
              };

              metadataRow = 7; // Reset metadata row position
              Object.entries(categoryData).forEach(([key, value]) => {
                if (!Array.isArray(value) && typeof value !== 'object') {
                  // Key cell with icon
                  worksheet.getCell(metadataRow, 1).value = '📋';
                  worksheet.getCell(metadataRow, 1).style = {
                    alignment: { horizontal: 'center', vertical: 'middle' },
                    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } }
                  };

                  // Label cell
                  worksheet.getCell(metadataRow, 2).value = key.replace(/([A-Z])/g, ' $1').trim();
                  worksheet.getCell(metadataRow, 2).style = {
                    font: { name: 'Segoe UI', size: 11, bold: true, color: { argb: colors.dark } },
                    alignment: { horizontal: 'left', vertical: 'middle' },
                    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } }
                  };

                  // Value cell
                  worksheet.mergeCells(`C${metadataRow}:E${metadataRow}`);
                  worksheet.getCell(metadataRow, 3).value = value;
                  worksheet.getCell(metadataRow, 3).style = {
                    font: { name: 'Segoe UI', size: 11, color: { argb: colors.dark } },
                    alignment: { horizontal: 'left', vertical: 'middle' },
                    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.white } },
                    border: {
                      left: { style: 'thin', color: { argb: colors.medium } },
                      right: { style: 'thin', color: { argb: colors.medium } }
                    }
                  };
                  metadataRow++;
                }
              });

              // Add stunning data table if found
              if (dataArray && dataArray.length > 0) {
                const startRow = metadataRow + 3;
                const headers = Object.keys(dataArray[0]);
                console.log(`📝 Creating beautiful data table with headers:`, headers);

                // Data section header
                worksheet.mergeCells(`A${startRow - 1}:J${startRow - 1}`);
                const dataHeaderCell = worksheet.getCell(startRow - 1, 1);
                dataHeaderCell.value = `📋 DETAILED DATA (${dataArray.length} Records)`;
                dataHeaderCell.style = {
                  font: { name: 'Segoe UI', size: 14, bold: true, color: { argb: colors.white } },
                  alignment: { horizontal: 'center', vertical: 'middle' },
                  fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: categoryColor } },
                  border: {
                    top: { style: 'medium', color: { argb: colors.dark } },
                    bottom: { style: 'medium', color: { argb: colors.dark } }
                  }
                };

                // Beautiful table headers with optimal height
                headers.forEach((header, index) => {
                  const cell = worksheet.getCell(startRow, index + 1);
                  cell.value = header.replace(/([A-Z])/g, ' $1').trim().toUpperCase();
                  cell.style = {
                    font: { name: 'Segoe UI', size: 11, bold: true, color: { argb: colors.white } },
                    alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
                    fill: {
                      type: 'gradient', gradient: 'angle', degree: 90,
                      stops: [
                        { position: 0, color: { argb: colors.dark } },
                        { position: 1, color: { argb: categoryColor } }
                      ]
                    },
                    border: {
                      top: { style: 'medium', color: { argb: colors.white } },
                      left: { style: 'thin', color: { argb: colors.white } },
                      bottom: { style: 'medium', color: { argb: colors.white } },
                      right: { style: 'thin', color: { argb: colors.white } }
                    }
                  };
                });

                // Set header row height for better visibility
                const headerRow = worksheet.getRow(startRow);
                headerRow.height = 30;

                // Beautiful data rows with alternating colors and smart formatting
                dataArray.forEach((item, rowIndex) => {
                  const isEvenRow = rowIndex % 2 === 0;
                  const rowColor = isEvenRow ? colors.white : colors.light;
                  let maxRowHeight = 20; // Minimum row height

                  headers.forEach((header, colIndex) => {
                    const cell = worksheet.getCell(startRow + rowIndex + 1, colIndex + 1);
                    let cellValue = item[header];

                    // Handle different data types with smart formatting
                    if (cellValue === null || cellValue === undefined) {
                      cellValue = '';
                    } else if (typeof cellValue === 'object') {
                      cellValue = JSON.stringify(cellValue, null, 2);
                      // Increase row height for JSON objects
                      const lines = cellValue.split('\n').length;
                      maxRowHeight = Math.max(maxRowHeight, Math.min(lines * 15, 80));
                    } else {
                      cellValue = String(cellValue);
                      // Calculate height needed for long text
                      if (cellValue.length > 50) {
                        const estimatedLines = Math.ceil(cellValue.length / 40);
                        maxRowHeight = Math.max(maxRowHeight, Math.min(estimatedLines * 15, 60));
                      }
                    }

                    cell.value = cellValue;

                    // Apply intelligent cell styling based on content
                    cell.style = {
                      font: { name: 'Segoe UI', size: 10, color: { argb: colors.dark } },
                      alignment: {
                        horizontal: 'left',
                        vertical: 'top',
                        wrapText: cellValue.length > 30 || cellValue.includes('\n')
                      },
                      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
                      border: {
                        top: { style: 'thin', color: { argb: colors.medium } },
                        left: { style: 'thin', color: { argb: colors.medium } },
                        bottom: { style: 'thin', color: { argb: colors.medium } },
                        right: { style: 'thin', color: { argb: colors.medium } }
                      }
                    };

                    // Apply data type specific formatting
                    applyDataTypeFormatting(cell, cellValue);
                  });

                  // Set the calculated row height
                  const dataRow = worksheet.getRow(startRow + rowIndex + 1);
                  dataRow.height = maxRowHeight;
                });

                // Add table footer
                const footerRow = startRow + dataArray.length + 1;
                worksheet.mergeCells(`A${footerRow}:J${footerRow}`);
                const footerCell = worksheet.getCell(footerRow, 1);
                footerCell.value = `✅ Total Records: ${dataArray.length} | Generated: ${new Date().toLocaleString()}`;
                footerCell.style = {
                  font: { name: 'Segoe UI', size: 10, italic: true, color: { argb: colors.dark } },
                  alignment: { horizontal: 'center', vertical: 'middle' },
                  fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.medium } },
                  border: {
                    top: { style: 'medium', color: { argb: categoryColor } }
                  }
                };
              } else {
                // Handle object data as beautiful key-value pairs if no array found
                console.log(`📊 Creating beautiful key-value display`);
                const kvStartRow = metadataRow + 2;

                worksheet.mergeCells(`A${kvStartRow}:J${kvStartRow}`);
                const kvHeaderCell = worksheet.getCell(kvStartRow, 1);
                kvHeaderCell.value = '📋 CONFIGURATION DATA';
                kvHeaderCell.style = {
                  font: { name: 'Segoe UI', size: 14, bold: true, color: { argb: colors.white } },
                  alignment: { horizontal: 'center', vertical: 'middle' },
                  fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: categoryColor } }
                };

                let kvRow = kvStartRow + 2;
                Object.entries(categoryData).forEach(([key, value]) => {
                  if (Array.isArray(value) || typeof value === 'object') {
                    worksheet.getCell(kvRow, 1).value = '📊';
                    worksheet.getCell(kvRow, 1).style = {
                      alignment: { horizontal: 'center', vertical: 'middle' },
                      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } }
                    };

                    worksheet.getCell(kvRow, 2).value = key.replace(/([A-Z])/g, ' $1').trim();
                    worksheet.getCell(kvRow, 2).style = {
                      font: { name: 'Segoe UI', size: 11, bold: true, color: { argb: colors.dark } },
                      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } }
                    };

                    worksheet.mergeCells(`C${kvRow}:J${kvRow}`);
                    worksheet.getCell(kvRow, 3).value = Array.isArray(value)
                      ? `Array with ${value.length} items`
                      : JSON.stringify(value, null, 2);
                    worksheet.getCell(kvRow, 3).style = {
                      font: { name: 'Consolas', size: 9, color: { argb: colors.dark } },
                      alignment: { horizontal: 'left', vertical: 'top', wrapText: true },
                      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.white } }
                    };
                    kvRow++;
                  }
                });
              }
            }

            // Add professional finishing touches and advanced formatting

            // Freeze panes for better navigation
            if (dataArray && dataArray.length > 0) {
              worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: metadataRow + 4 }];
            }

            // Advanced auto-sizing with intelligent column width optimization
            optimizeColumnWidths(worksheet, dataArray);

            // Optimize row heights for content
            optimizeRowHeights(worksheet, dataArray, metadataRow);

            // Add sheet protection (optional)
            worksheet.protect('SalixSOP2024', {
              selectLockedCells: true,
              selectUnlockedCells: true,
              formatCells: false,
              formatColumns: false,
              formatRows: false,
              insertRows: false,
              insertColumns: false,
              insertHyperlinks: false,
              deleteRows: false,
              deleteColumns: false,
              sort: false,
              autoFilter: false,
              pivotTables: false
            });

            // Add print settings for professional output
            worksheet.pageSetup = {
              paperSize: 9, // A4
              orientation: 'landscape',
              fitToPage: true,
              fitToWidth: 1,
              fitToHeight: 0,
              margins: {
                left: 0.7,
                right: 0.7,
                top: 0.75,
                bottom: 0.75,
                header: 0.3,
                footer: 0.3
              },
              printArea: `A1:J${worksheet.rowCount}`,
              printTitlesRow: '1:5'
            };

            // Add header and footer for printing
            worksheet.headerFooter = {
              firstHeader: `&C&"Segoe UI,Bold"&18${emoji} ${category.toUpperCase().replace(/([A-Z])/g, ' $1').trim()}`,
              firstFooter: '&L&"Segoe UI"&10Salix SOP Management System&C&"Segoe UI"&10Page &P of &N&R&"Segoe UI"&10&D &T',
              evenHeader: `&C&"Segoe UI,Bold"&18${emoji} ${category.toUpperCase().replace(/([A-Z])/g, ' $1').trim()}`,
              evenFooter: '&L&"Segoe UI"&10Salix SOP Management System&C&"Segoe UI"&10Page &P of &N&R&"Segoe UI"&10&D &T',
              oddHeader: `&C&"Segoe UI,Bold"&18${emoji} ${category.toUpperCase().replace(/([A-Z])/g, ' $1').trim()}`,
              oddFooter: '&L&"Segoe UI"&10Salix SOP Management System&C&"Segoe UI"&10Page &P of &N&R&"Segoe UI"&10&D &T'
            };

          } else {
            console.log(`⚠️ Skipping empty category: ${category}`);
          }
        });

        // Add a beautiful summary sheet
        const summarySheet = workbook.addWorksheet('📊 Data Summary');
        summarySheet.columns = Array(6).fill(0).map(() => ({ width: 20 }));

        // Summary header
        summarySheet.mergeCells('A1:F3');
        const summaryHeaderCell = summarySheet.getCell('A1');
        summaryHeaderCell.value = '📊 BACKUP SUMMARY REPORT\n\n🔍 Data Categories Overview';
        summaryHeaderCell.style = {
          font: { name: 'Segoe UI', size: 18, bold: true, color: { argb: colors.white } },
          alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
          fill: {
            type: 'gradient', gradient: 'angle', degree: 135,
            stops: [
              { position: 0, color: { argb: colors.info } },
              { position: 1, color: { argb: colors.primary } }
            ]
          },
          border: {
            top: { style: 'thick', color: { argb: colors.dark } },
            left: { style: 'thick', color: { argb: colors.dark } },
            bottom: { style: 'thick', color: { argb: colors.dark } },
            right: { style: 'thick', color: { argb: colors.dark } }
          }
        };

        // Summary table headers
        const summaryHeaders = ['📋 Category', '📊 Record Count', '📅 Last Updated', '🎯 Priority', '📈 Status', '💾 Size'];
        summaryHeaders.forEach((header, index) => {
          const cell = summarySheet.getCell(5, index + 1);
          cell.value = header;
          cell.style = {
            font: { name: 'Segoe UI', size: 12, bold: true, color: { argb: colors.white } },
            alignment: { horizontal: 'center', vertical: 'middle' },
            fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.dark } },
            border: {
              top: { style: 'medium', color: { argb: colors.white } },
              left: { style: 'thin', color: { argb: colors.white } },
              bottom: { style: 'medium', color: { argb: colors.white } },
              right: { style: 'thin', color: { argb: colors.white } }
            }
          };
        });

        // Summary data rows
        Object.entries(data.data || {}).forEach(([category, categoryData], index) => {
          const row = 6 + index;
          const isEvenRow = index % 2 === 0;
          const rowColor = isEvenRow ? colors.white : colors.light;

          const categoryInfo = [
            `${categoryEmojis[category] || '📊'} ${category.replace(/([A-Z])/g, ' $1').trim()}`,
            categoryData?.submissions?.length || categoryData?.templates?.length || categoryData?.users?.length ||
            categoryData?.locations?.length || categoryData?.notifications?.length || categoryData?.auditLogs?.length ||
            Object.keys(categoryData || {}).length || 0,
            new Date().toLocaleDateString(),
            ['sopSubmissions', 'sopTemplates', 'formFieldDefinitions', 'fileAttachments', 'auditLogs', 'complianceRules'].includes(category) ? '🔴 Critical' :
            ['userData', 'userSettings', 'rbacRoles', 'systemConfiguration', 'tenantData', 'locationData', 'notifications', 'emailTemplates', 'conversations'].includes(category) ? '🟡 Important' : '🟢 Optional',
            '✅ Exported',
            `${JSON.stringify(categoryData).length} bytes`
          ];

          categoryInfo.forEach((info, colIndex) => {
            const cell = summarySheet.getCell(row, colIndex + 1);
            cell.value = info;
            cell.style = {
              font: { name: 'Segoe UI', size: 10, color: { argb: colors.dark } },
              alignment: { horizontal: 'center', vertical: 'middle' },
              fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
              border: {
                top: { style: 'thin', color: { argb: colors.medium } },
                left: { style: 'thin', color: { argb: colors.medium } },
                bottom: { style: 'thin', color: { argb: colors.medium } },
                right: { style: 'thin', color: { argb: colors.medium } }
              }
            };
          });
        });

      } else {
        console.log('⚠️ No data found in backup object');
      }

      // Generate and download
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showSuccessAlert('Excel Export Complete', 'Excel file has been generated and downloaded successfully.');
    } catch (error) {
      console.error('Excel generation failed:', error);
      showErrorAlert('Excel Export Failed', 'Failed to create Excel file. Please try JSON or CSV format.');
    }
  };

  const handleFullBackup = async () => {
    const selectedOptions = Object.entries(backupOptions).filter(([_, selected]) => selected);

    if (selectedOptions.length === 0) {
      showWarningAlert('No Data Selected', 'Please select at least one data type to backup.');
      return;
    }

    try {
      setIsBackingUp(true);

      const backupData = await generateBackupData();
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

      let filename: string;
      let formatLabel: string;

      switch (exportFormat) {
        case 'csv':
          filename = `salix-sop-backup-${timestamp}.csv`;
          formatLabel = 'CSV';
          downloadCSV(backupData, filename);
          break;
        case 'excel':
          filename = `salix-sop-backup-${timestamp}.xlsx`;
          formatLabel = 'Excel';
          await downloadExcel(backupData, filename);
          break;
        case 'json':
        default:
          filename = `salix-sop-backup-${timestamp}.json`;
          formatLabel = 'JSON';
          downloadBackup(backupData, filename);
          break;
      }

      const backupDate = new Date().toISOString();
      setLastBackupDate(backupDate);
      localStorage.setItem('lastSOPBackupDate', backupDate);

      showSuccessAlert(
        'Backup Complete',
        `SOP database backup saved as ${filename} (${formatLabel} format). Backup includes: ${selectedOptions.map(([key]) => key.replace(/([A-Z])/g, ' $1').toLowerCase()).join(', ')}.`
      );

    } catch (error: any) {
      console.error('Backup failed:', error);
      showErrorAlert('Backup Failed', error.message || 'Failed to create database backup');
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleQuickBackup = async () => {
    try {
      setIsBackingUp(true);

      // Save current backup options
      const originalOptions = { ...backupOptions };

      // Set quick backup options (critical data only)
      setBackupOptions({
        // Core Operational Data (Critical) - ON
        sopSubmissions: true,
        sopTemplates: true,
        formFieldDefinitions: true,
        fileAttachments: false, // Skip for quick backup (large files)

        // Compliance & Audit Data (Critical) - ON
        auditLogs: true,
        complianceRules: true,

        // User & Security Data (Important) - Essential only
        userData: false, // Skip sensitive data in quick backup
        userSettings: false,
        rbacRoles: true, // Keep for security restore

        // System & Configuration (Important) - ON
        systemConfiguration: true,
        tenantData: true,
        locationData: true,

        // Communication & Workflow (Important) - OFF for quick backup
        notifications: false,
        emailTemplates: false,
        conversations: false,

        // Analytics & Performance (Optional) - OFF
        dashboardMetrics: false
      });

      // Quick backup with essential data only
      const quickBackupData = await generateBackupData();

      // Restore original options
      setBackupOptions(originalOptions);

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

      let filename: string;
      let formatLabel: string;

      switch (exportFormat) {
        case 'csv':
          filename = `salix-sop-quick-backup-${timestamp}.csv`;
          formatLabel = 'CSV';
          downloadCSV(quickBackupData, filename);
          break;
        case 'excel':
          filename = `salix-sop-quick-backup-${timestamp}.xlsx`;
          formatLabel = 'Excel';
          await downloadExcel(quickBackupData, filename);
          break;
        case 'json':
        default:
          filename = `salix-sop-quick-backup-${timestamp}.json`;
          formatLabel = 'JSON';
          downloadBackup(quickBackupData, filename);
          break;
      }

      const backupDate = new Date().toISOString();
      setLastBackupDate(backupDate);
      localStorage.setItem('lastSOPBackupDate', backupDate);

      showSuccessAlert(
        'Quick Backup Complete',
        `SOP quick backup saved as ${filename} (${formatLabel} format).`
      );

    } catch (error: any) {
      console.error('Quick backup failed:', error);
      showErrorAlert('Quick Backup Failed', error.message || 'Failed to create quick backup');
    } finally {
      setIsBackingUp(false);
    }
  };

  // Advanced Excel optimization methods
  const optimizeColumnWidths = (worksheet: any, dataArray: any[]) => {
    console.log('🎯 Optimizing column widths for professional display...');

    // Get all columns
    const columns = worksheet.columns;
    if (!columns || columns.length === 0) return;

    columns.forEach((column: any, colIndex: number) => {
      let maxWidth = 12; // Minimum readable width
      let hasLongContent = false;

      // Analyze content in this column to determine optimal width
      for (let rowIndex = 1; rowIndex <= worksheet.rowCount; rowIndex++) {
        const cell = worksheet.getCell(rowIndex, colIndex + 1);
        if (cell && cell.value) {
          const cellValue = String(cell.value);
          const contentLength = cellValue.length;

          // Check for different content types
          if (cellValue.includes('\n') || contentLength > 50) {
            hasLongContent = true;
          }

          // Calculate optimal width based on content
          if (contentLength > 0) {
            // For headers, add extra space
            const isHeader = rowIndex <= 5;
            const calculatedWidth = isHeader ?
              Math.min(contentLength * 1.2, 40) :
              Math.min(contentLength * 0.8, 35);

            maxWidth = Math.max(maxWidth, calculatedWidth);
          }
        }
      }

      // Apply intelligent width constraints
      if (hasLongContent) {
        // For columns with long content, set moderate width and enable wrapping
        column.width = Math.min(Math.max(maxWidth, 20), 45);
      } else {
        // For normal content, optimize for readability
        column.width = Math.min(Math.max(maxWidth, 15), 30);
      }

      console.log(`📏 Column ${colIndex + 1}: width set to ${column.width} (hasLongContent: ${hasLongContent})`);
    });
  };

  const optimizeRowHeights = (worksheet: any, dataArray: any[], metadataRow: number) => {
    console.log('📐 Optimizing row heights for content visibility...');

    // Set minimum row height for better readability
    const minRowHeight = 18;
    const headerRowHeight = 25;

    // Optimize header rows
    for (let i = 1; i <= metadataRow + 3; i++) {
      const row = worksheet.getRow(i);
      if (row) {
        row.height = headerRowHeight;

        // Enable text wrapping for header cells
        row.eachCell((cell: any) => {
          if (cell.style) {
            cell.style.alignment = {
              ...cell.style.alignment,
              wrapText: true,
              vertical: 'middle'
            };
          }
        });
      }
    }

    // Optimize data rows
    if (dataArray && dataArray.length > 0) {
      dataArray.forEach((item, index) => {
        const rowIndex = metadataRow + 4 + index;
        const row = worksheet.getRow(rowIndex);

        if (row) {
          let maxContentHeight = minRowHeight;

          // Check each cell in the row for content that might need more height
          row.eachCell((cell: any, colNumber: number) => {
            if (cell && cell.value) {
              const cellValue = String(cell.value);

              // Calculate needed height based on content
              const lineCount = (cellValue.match(/\n/g) || []).length + 1;
              const estimatedHeight = Math.max(minRowHeight, lineCount * 15);

              // For long content without line breaks, estimate wrapping
              if (cellValue.length > 50 && lineCount === 1) {
                const estimatedLines = Math.ceil(cellValue.length / 40);
                maxContentHeight = Math.max(maxContentHeight, estimatedLines * 15);
              } else {
                maxContentHeight = Math.max(maxContentHeight, estimatedHeight);
              }

              // Apply text wrapping and formatting based on content type
              cell.style = {
                ...cell.style,
                alignment: {
                  horizontal: 'left',
                  vertical: 'top',
                  wrapText: true
                }
              };

              // Apply data type specific formatting
              applyDataTypeFormatting(cell, cellValue);
            }
          });

          // Set the calculated row height (max 100 to prevent extremely tall rows)
          row.height = Math.min(maxContentHeight, 100);
        }
      });
    }
  };

  const applyDataTypeFormatting = (cell: any, value: string) => {
    // Date formatting
    if (value.match(/^\d{4}-\d{2}-\d{2}/) || value.includes('T') && value.includes('Z')) {
      try {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          cell.value = date;
          cell.numFmt = 'yyyy-mm-dd hh:mm:ss';
          return;
        }
      } catch (e) {
        // Keep as string if date parsing fails
      }
    }

    // Number formatting
    if (!isNaN(Number(value)) && value !== '' && !value.includes('-') && value.length < 15) {
      const numValue = Number(value);
      if (Number.isInteger(numValue)) {
        cell.value = numValue;
        cell.numFmt = '#,##0';
      } else {
        cell.value = numValue;
        cell.numFmt = '#,##0.00';
      }
      return;
    }

    // JSON object formatting
    if ((value.startsWith('{') && value.endsWith('}')) || (value.startsWith('[') && value.endsWith(']'))) {
      try {
        const parsed = JSON.parse(value);
        cell.value = JSON.stringify(parsed, null, 2);
        cell.style = {
          ...cell.style,
          font: { name: 'Consolas', size: 9 },
          alignment: { horizontal: 'left', vertical: 'top', wrapText: true }
        };
        return;
      } catch (e) {
        // Keep as string if JSON parsing fails
      }
    }

    // Boolean formatting
    if (value === 'true' || value === 'false') {
      cell.value = value === 'true';
      cell.style = {
        ...cell.style,
        font: { bold: true, color: { argb: value === 'true' ? 'FF059669' : 'FFDC2626' } }
      };
      return;
    }

    // URL formatting
    if (value.startsWith('http://') || value.startsWith('https://')) {
      cell.value = { text: value, hyperlink: value };
      cell.style = {
        ...cell.style,
        font: { color: { argb: 'FF2563EB' }, underline: true }
      };
      return;
    }

    // Email formatting
    if (value.includes('@') && value.includes('.') && !value.includes(' ')) {
      cell.value = { text: value, hyperlink: `mailto:${value}` };
      cell.style = {
        ...cell.style,
        font: { color: { argb: 'FF2563EB' }, underline: true }
      };
      return;
    }

    // Default text formatting for long content
    if (value.length > 100) {
      cell.style = {
        ...cell.style,
        alignment: { horizontal: 'left', vertical: 'top', wrapText: true }
      };
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium text-gray-900 flex items-center">
              <i className="fas fa-database text-blue-600 mr-3"></i>
              SOP Database Backup
            </h3>
            <p className="text-gray-600 mt-1">Export and backup your SOP system data</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleQuickBackup}
              disabled={isBackingUp}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center disabled:opacity-50"
            >
              <i className="fas fa-download mr-2"></i>
              {isBackingUp ? 'Processing...' : 'Quick Backup'}
            </button>
          </div>
        </div>

        {lastBackupDate && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-800">
              <i className="fas fa-check-circle mr-2"></i>
              Last backup: {new Date(lastBackupDate).toLocaleString()}
            </p>
          </div>
        )}
      </div>

      {/* Backup Options */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h4 className="text-md font-medium text-gray-900 mb-6">Select Data to Backup</h4>

        {/* Critical Data Section */}
        <div className="mb-6">
          <div className="flex items-center mb-3">
            <i className="fas fa-exclamation-circle text-red-500 mr-2"></i>
            <h5 className="text-sm font-semibold text-red-700 uppercase tracking-wide">Critical Data</h5>
            <span className="ml-2 text-xs text-red-600">(Essential for disaster recovery)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-6">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.sopSubmissions}
                onChange={() => handleOptionChange('sopSubmissions')}
                className="rounded border-gray-300 text-red-600 focus:ring-red-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">SOP Submissions</span>
              <span className="ml-2 text-xs text-gray-500">(All submitted SOPs and data)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.sopTemplates}
                onChange={() => handleOptionChange('sopTemplates')}
                className="rounded border-gray-300 text-red-600 focus:ring-red-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">SOP Templates</span>
              <span className="ml-2 text-xs text-gray-500">(Template definitions and forms)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.formFieldDefinitions}
                onChange={() => handleOptionChange('formFieldDefinitions')}
                className="rounded border-gray-300 text-red-600 focus:ring-red-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">Form Field Definitions</span>
              <span className="ml-2 text-xs text-gray-500">(Dynamic form structures)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.fileAttachments}
                onChange={() => handleOptionChange('fileAttachments')}
                className="rounded border-gray-300 text-red-600 focus:ring-red-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">File Attachments</span>
              <span className="ml-2 text-xs text-gray-500">(Documents, images, signatures)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.auditLogs}
                onChange={() => handleOptionChange('auditLogs')}
                className="rounded border-gray-300 text-red-600 focus:ring-red-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">Audit Logs</span>
              <span className="ml-2 text-xs text-gray-500">(Complete activity trail)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.complianceRules}
                onChange={() => handleOptionChange('complianceRules')}
                className="rounded border-gray-300 text-red-600 focus:ring-red-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">Compliance Rules</span>
              <span className="ml-2 text-xs text-gray-500">(USDA, FDA, HACCP regulations)</span>
            </label>
          </div>
        </div>

        {/* Important Data Section */}
        <div className="mb-6">
          <div className="flex items-center mb-3">
            <i className="fas fa-exclamation-triangle text-yellow-500 mr-2"></i>
            <h5 className="text-sm font-semibold text-yellow-700 uppercase tracking-wide">Important Data</h5>
            <span className="ml-2 text-xs text-yellow-600">(Significant impact if lost)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-6">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.userData}
                onChange={() => handleOptionChange('userData')}
                className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">User Data</span>
              <span className="ml-2 text-xs text-red-500">(⚠️ Sensitive - Admin only)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.userSettings}
                onChange={() => handleOptionChange('userSettings')}
                className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">User Settings</span>
              <span className="ml-2 text-xs text-gray-500">(Preferences and configurations)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.rbacRoles}
                onChange={() => handleOptionChange('rbacRoles')}
                className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">RBAC Roles</span>
              <span className="ml-2 text-xs text-gray-500">(Role-based access control)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.systemConfiguration}
                onChange={() => handleOptionChange('systemConfiguration')}
                className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">System Configuration</span>
              <span className="ml-2 text-xs text-gray-500">(Settings and system rules)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.tenantData}
                onChange={() => handleOptionChange('tenantData')}
                className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">Tenant Data</span>
              <span className="ml-2 text-xs text-gray-500">(Organization information)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.locationData}
                onChange={() => handleOptionChange('locationData')}
                className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">Location Data</span>
              <span className="ml-2 text-xs text-gray-500">(Facility and site information)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.notifications}
                onChange={() => handleOptionChange('notifications')}
                className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">Notifications</span>
              <span className="ml-2 text-xs text-gray-500">(Communication history)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.emailTemplates}
                onChange={() => handleOptionChange('emailTemplates')}
                className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">Email Templates</span>
              <span className="ml-2 text-xs text-gray-500">(Standardized communications)</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.conversations}
                onChange={() => handleOptionChange('conversations')}
                className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">Conversations</span>
              <span className="ml-2 text-xs text-orange-500">(⚠️ May contain sensitive info)</span>
            </label>
          </div>
        </div>

        {/* Optional Data Section */}
        <div className="mb-4">
          <div className="flex items-center mb-3">
            <i className="fas fa-info-circle text-green-500 mr-2"></i>
            <h5 className="text-sm font-semibold text-green-700 uppercase tracking-wide">Optional Data</h5>
            <span className="ml-2 text-xs text-green-600">(Nice-to-have for analytics)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-6">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={backupOptions.dashboardMetrics}
                onChange={() => handleOptionChange('dashboardMetrics')}
                className="rounded border-gray-300 text-green-600 focus:ring-green-500"
              />
              <span className="ml-3 text-sm font-medium text-gray-700">Dashboard Metrics</span>
              <span className="ml-2 text-xs text-gray-500">(Performance and analytics data)</span>
            </label>
          </div>
        </div>
      </div>

      {/* Export Format Selection */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h4 className="text-md font-medium text-gray-900 mb-4">Export Format</h4>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
            <input
              type="radio"
              name="exportFormat"
              value="json"
              checked={exportFormat === 'json'}
              onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
              className="text-blue-600 focus:ring-blue-500"
            />
            <div className="ml-3">
              <div className="text-sm font-medium text-gray-700">JSON</div>
              <div className="text-xs text-gray-500">Structured data format</div>
            </div>
          </label>

          <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
            <input
              type="radio"
              name="exportFormat"
              value="csv"
              checked={exportFormat === 'csv'}
              onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
              className="text-blue-600 focus:ring-blue-500"
            />
            <div className="ml-3">
              <div className="text-sm font-medium text-gray-700">CSV</div>
              <div className="text-xs text-gray-500">Spreadsheet compatible</div>
            </div>
          </label>

          <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
            <input
              type="radio"
              name="exportFormat"
              value="excel"
              checked={exportFormat === 'excel'}
              onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
              className="text-blue-600 focus:ring-blue-500"
            />
            <div className="ml-3">
              <div className="text-sm font-medium text-gray-700">Excel</div>
              <div className="text-xs text-gray-500">Professional formatting</div>
            </div>
          </label>
        </div>
      </div>

      {/* Backup Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-md font-medium text-gray-900">Create Backup</h4>
            <p className="text-sm text-gray-600 mt-1">
              Generate a comprehensive backup of selected SOP system data
            </p>
          </div>

          <button
            onClick={handleFullBackup}
            disabled={isBackingUp || Object.values(backupOptions).every(v => !v)}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <i className={`${isBackingUp ? 'fas fa-spinner fa-spin' : 'fas fa-download'} mr-2`}></i>
            {isBackingUp ? 'Creating Backup...' : 'Create Full Backup'}
          </button>
        </div>

        {Object.values(backupOptions).every(v => !v) && (
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800">
              <i className="fas fa-exclamation-triangle mr-2"></i>
              Please select at least one data type to backup.
            </p>
          </div>
        )}
      </div>

      {/* Information Panel */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h4 className="text-md font-medium text-blue-900 mb-3">
          <i className="fas fa-info-circle mr-2"></i>
          Backup Information
        </h4>
        <div className="space-y-2 text-sm text-blue-800">
          <p>• Backups include all selected data with proper formatting and metadata</p>
          <p>• User data is sensitive and should only be backed up by administrators</p>
          <p>• Excel format provides the most comprehensive and readable output</p>
          <p>• Quick backup includes critical data only (submissions, templates, compliance rules, system config)</p>
          <p>• All backups are timestamped and include system version information</p>
        </div>
      </div>
    </div>
  );
};

export default SOPDatabaseBackup;
