import React, { useState } from 'react';
import { showSuccessAlert, showErrorAlert } from './AlertManager';

interface AdminPasswordResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    _id: string;
    name: string;
    email: string;
  } | null;
  onPasswordReset?: () => void;
}

const AdminPasswordResetModal: React.FC<AdminPasswordResetModalProps> = ({ 
  isOpen, 
  onClose, 
  user, 
  onPasswordReset 
}) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    new: false,
    confirm: false
  });

  const togglePasswordVisibility = (field: 'new' | 'confirm') => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewPassword(password);
    setConfirmPassword(password);
  };

  const validateForm = () => {
    if (!newPassword) {
      showErrorAlert('Validation Error', 'Please enter a new password');
      return false;
    }

    if (newPassword.length < 6) {
      showErrorAlert('Validation Error', 'Password must be at least 6 characters long');
      return false;
    }

    if (newPassword !== confirmPassword) {
      showErrorAlert('Validation Error', 'Passwords do not match');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user || !validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const token = localStorage.getItem('token');
      const apiUrl = import.meta.env.PROD ? 'https://albion-prod-production.up.railway.app/api' : '/api';

      const response = await fetch(`${apiUrl}/admin/users/${user._id}/reset-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          newPassword: newPassword
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        showSuccessAlert(
          'Password Reset Successful',
          `Password has been reset for ${user.name}. The user should be notified of their new password.`
        );
        
        // Reset form
        setNewPassword('');
        setConfirmPassword('');
        
        // Call callback if provided
        if (onPasswordReset) {
          onPasswordReset();
        }
        
        onClose();
      } else {
        showErrorAlert('Password Reset Failed', data.message || 'Failed to reset password');
      }
    } catch (error) {
      console.error('Password reset error:', error);
      showErrorAlert('Error', 'An error occurred while resetting the password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setNewPassword('');
    setConfirmPassword('');
    setShowPasswords({
      new: false,
      confirm: false
    });
    onClose();
  };

  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Reset User Password</h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6">
          {/* User Info */}
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-center mb-2">
              <i className="fas fa-exclamation-triangle text-yellow-500 mr-2"></i>
              <span className="font-medium text-yellow-800">Admin Action</span>
            </div>
            <div className="flex items-center">
              <i className="fas fa-user-circle text-gray-500 text-2xl mr-3"></i>
              <div>
                <p className="font-medium text-gray-900">{user.name}</p>
                <p className="text-sm text-gray-600">{user.email}</p>
              </div>
            </div>
            <p className="text-sm text-yellow-700 mt-2">
              You are about to reset this user's password. Make sure to securely communicate the new password to them.
            </p>
          </div>

          {/* New Password */}
          <div className="mb-4">
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-2">
              New Password
            </label>
            <div className="relative">
              <input
                type={showPasswords.new ? 'text' : 'password'}
                id="newPassword"
                name="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-20"
                placeholder="Enter new password"
                required
              />
              <div className="absolute inset-y-0 right-0 flex items-center">
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility('new')}
                  className="px-2 text-gray-400 hover:text-gray-600"
                >
                  <i className={`fas ${showPasswords.new ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
                <button
                  type="button"
                  onClick={generateRandomPassword}
                  className="px-2 text-blue-500 hover:text-blue-700"
                  title="Generate random password"
                >
                  <i className="fas fa-random"></i>
                </button>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">Password must be at least 6 characters long</p>
          </div>

          {/* Confirm Password */}
          <div className="mb-6">
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                type={showPasswords.confirm ? 'text' : 'password'}
                id="confirmPassword"
                name="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10"
                placeholder="Confirm new password"
                required
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility('confirm')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
              >
                <i className={`fas ${showPasswords.confirm ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          {/* Password Strength Indicator */}
          {newPassword && (
            <div className="mb-6">
              <div className="text-xs text-gray-600 mb-2">Password Strength:</div>
              <div className="flex space-x-1">
                <div className={`h-2 w-1/4 rounded ${newPassword.length >= 6 ? 'bg-red-400' : 'bg-gray-200'}`}></div>
                <div className={`h-2 w-1/4 rounded ${newPassword.length >= 8 ? 'bg-yellow-400' : 'bg-gray-200'}`}></div>
                <div className={`h-2 w-1/4 rounded ${newPassword.length >= 10 && /[A-Z]/.test(newPassword) ? 'bg-blue-400' : 'bg-gray-200'}`}></div>
                <div className={`h-2 w-1/4 rounded ${newPassword.length >= 12 && /[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword) && /[^A-Za-z0-9]/.test(newPassword) ? 'bg-green-400' : 'bg-gray-200'}`}></div>
              </div>
            </div>
          )}

          {/* Security Notice */}
          <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start">
              <i className="fas fa-info-circle text-blue-500 mt-0.5 mr-2"></i>
              <div className="text-sm text-blue-700">
                <p className="font-medium mb-1">Security Notice:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>This action will be logged for security audit</li>
                  <li>The user will need to use this new password to log in</li>
                  <li>Consider requiring the user to change their password on next login</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex space-x-3">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <i className="fas fa-spinner fa-spin mr-2"></i>
                  Resetting...
                </span>
              ) : (
                'Reset Password'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminPasswordResetModal;
