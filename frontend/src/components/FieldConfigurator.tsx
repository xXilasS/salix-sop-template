import React, { useState } from 'react';
import { Field, ValidationRule, FieldOption } from '../types/sop.types';
import { themeClasses } from '../utils/themeClasses';

interface FieldConfiguratorProps {
  field: Field;
  onUpdate: (field: Field) => void;
  onClose: () => void;
}

const FieldConfigurator: React.FC<FieldConfiguratorProps> = ({ field, onUpdate, onClose }) => {
  const [editingField, setEditingField] = useState<Field>({ ...field });
  const [activeTab, setActiveTab] = useState<'basic' | 'validation' | 'styling' | 'advanced'>('basic');

  // Field type configurations
  const fieldTypeConfig = {
    text: { hasOptions: false, hasPlaceholder: true, hasDefaultValue: true },
    textarea: { hasOptions: false, hasPlaceholder: true, hasDefaultValue: true },
    number: { hasOptions: false, hasPlaceholder: true, hasDefaultValue: true },
    date: { hasOptions: false, hasPlaceholder: false, hasDefaultValue: true },
    time: { hasOptions: false, hasPlaceholder: false, hasDefaultValue: true },
    select: { hasOptions: true, hasPlaceholder: true, hasDefaultValue: true },
    radio: { hasOptions: true, hasPlaceholder: false, hasDefaultValue: true },
    checkbox: { hasOptions: false, hasPlaceholder: false, hasDefaultValue: true },
    temperature: { hasOptions: false, hasPlaceholder: true, hasDefaultValue: true },
    weight: { hasOptions: false, hasPlaceholder: true, hasDefaultValue: true },
    initials: { hasOptions: false, hasPlaceholder: true, hasDefaultValue: false },
    signature: { hasOptions: false, hasPlaceholder: false, hasDefaultValue: false },
    yesno: { hasOptions: false, hasPlaceholder: false, hasDefaultValue: true },
    passfail: { hasOptions: false, hasPlaceholder: false, hasDefaultValue: true },
    lotNumber: { hasOptions: false, hasPlaceholder: true, hasDefaultValue: false },
    species: { hasOptions: true, hasPlaceholder: true, hasDefaultValue: true },
    fileUpload: { hasOptions: false, hasPlaceholder: false, hasDefaultValue: false },
    heading: { hasOptions: false, hasPlaceholder: false, hasDefaultValue: true },
    divider: { hasOptions: false, hasPlaceholder: false, hasDefaultValue: false },
    table: { hasOptions: false, hasPlaceholder: false, hasDefaultValue: false }
  };

  const currentConfig = fieldTypeConfig[editingField.type as keyof typeof fieldTypeConfig] || 
    { hasOptions: false, hasPlaceholder: true, hasDefaultValue: true };

  // Add validation rule
  const addValidationRule = () => {
    const newRule: ValidationRule = {
      type: 'required',
      value: true,
      message: 'This field is required'
    };
    
    setEditingField(prev => ({
      ...prev,
      validation: [...(prev.validation || []), newRule]
    }));
  };

  // Remove validation rule
  const removeValidationRule = (index: number) => {
    setEditingField(prev => ({
      ...prev,
      validation: prev.validation?.filter((_, i) => i !== index) || []
    }));
  };

  // Update validation rule
  const updateValidationRule = (index: number, updates: Partial<ValidationRule>) => {
    setEditingField(prev => ({
      ...prev,
      validation: prev.validation?.map((rule, i) => 
        i === index ? { ...rule, ...updates } : rule
      ) || []
    }));
  };

  // Add field option
  const addFieldOption = () => {
    const newOption: FieldOption = {
      label: 'New Option',
      value: `option_${Date.now()}`
    };
    
    setEditingField(prev => ({
      ...prev,
      options: [...(prev.options || []), newOption]
    }));
  };

  // Remove field option
  const removeFieldOption = (index: number) => {
    setEditingField(prev => ({
      ...prev,
      options: prev.options?.filter((_, i) => i !== index) || []
    }));
  };

  // Update field option
  const updateFieldOption = (index: number, updates: Partial<FieldOption>) => {
    setEditingField(prev => ({
      ...prev,
      options: prev.options?.map((option, i) => 
        i === index ? { ...option, ...updates } : option
      ) || []
    }));
  };

  // Save changes
  const handleSave = () => {
    onUpdate(editingField);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className={`relative top-10 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md ${themeClasses.bg.card} ${themeClasses.border.default}`}>
        <div className="mt-3">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h3 className={`text-lg font-medium ${themeClasses.readability.heading}`}>
              Configure Field: {editingField.label}
            </h3>
            <button
              onClick={onClose}
              className={`${themeClasses.text.secondary} hover:${themeClasses.text.primary} transition-colors`}
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex space-x-1 mb-6">
            {[
              { id: 'basic', label: 'Basic', icon: 'fas fa-edit' },
              { id: 'validation', label: 'Validation', icon: 'fas fa-check-circle' },
              { id: 'styling', label: 'Styling', icon: 'fas fa-paint-brush' },
              { id: 'advanced', label: 'Advanced', icon: 'fas fa-cogs' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                  activeTab === tab.id 
                    ? `${themeClasses.button.primary} border-b-2 border-blue-500` 
                    : themeClasses.button.secondary
                }`}
              >
                <i className={`${tab.icon} mr-2`}></i>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="max-h-96 overflow-y-auto">
            {/* Basic Tab */}
            {activeTab === 'basic' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Field Label <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={editingField.label}
                      onChange={(e) => setEditingField(prev => ({ ...prev, label: e.target.value }))}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                      placeholder="Enter field label"
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Field Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={editingField.name}
                      onChange={(e) => setEditingField(prev => ({ ...prev, name: e.target.value }))}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                      placeholder="field_name"
                    />
                  </div>
                </div>

                {currentConfig.hasPlaceholder && (
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Placeholder Text
                    </label>
                    <input
                      type="text"
                      value={editingField.placeholder || ''}
                      onChange={(e) => setEditingField(prev => ({ ...prev, placeholder: e.target.value }))}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                      placeholder="Enter placeholder text"
                    />
                  </div>
                )}

                <div>
                  <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                    Help Text
                  </label>
                  <textarea
                    value={editingField.helpText || ''}
                    onChange={(e) => setEditingField(prev => ({ ...prev, helpText: e.target.value }))}
                    className="block w-full px-3 py-2 form-input-theme rounded-md"
                    rows={2}
                    placeholder="Optional help text for users"
                  />
                </div>

                {currentConfig.hasDefaultValue && (
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Default Value
                    </label>
                    <input
                      type="text"
                      value={editingField.defaultValue || ''}
                      onChange={(e) => setEditingField(prev => ({ ...prev, defaultValue: e.target.value }))}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                      placeholder="Default value"
                    />
                  </div>
                )}

                <div className="flex items-center space-x-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={editingField.required}
                      onChange={(e) => setEditingField(prev => ({ ...prev, required: e.target.checked }))}
                      className="mr-2"
                    />
                    <span className={`text-sm ${themeClasses.readability.label}`}>Required Field</span>
                  </label>

                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={editingField.isCriticalControlPoint || false}
                      onChange={(e) => setEditingField(prev => ({ ...prev, isCriticalControlPoint: e.target.checked }))}
                      className="mr-2"
                    />
                    <span className={`text-sm ${themeClasses.readability.label}`}>Critical Control Point (CCP)</span>
                  </label>
                </div>

                {/* Field Options for select/radio fields */}
                {currentConfig.hasOptions && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <label className={`block text-sm font-medium ${themeClasses.readability.label}`}>
                        Field Options
                      </label>
                      <button
                        onClick={addFieldOption}
                        className={`${themeClasses.button.primary} px-3 py-1 text-xs rounded transition-all duration-200`}
                      >
                        <i className="fas fa-plus mr-1"></i>Add Option
                      </button>
                    </div>
                    <div className="space-y-2">
                      {(editingField.options || []).map((option, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <input
                            type="text"
                            value={option.label}
                            onChange={(e) => updateFieldOption(index, { label: e.target.value })}
                            className="flex-1 px-3 py-2 form-input-theme rounded-md text-sm"
                            placeholder="Option label"
                          />
                          <input
                            type="text"
                            value={option.value}
                            onChange={(e) => updateFieldOption(index, { value: e.target.value })}
                            className="w-32 px-3 py-2 form-input-theme rounded-md text-sm"
                            placeholder="Value"
                          />
                          <button
                            onClick={() => removeFieldOption(index)}
                            className="px-2 py-2 text-red-500 hover:text-red-700 transition-colors"
                          >
                            <i className="fas fa-trash text-sm"></i>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Validation Tab */}
            {activeTab === 'validation' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className={`text-md font-medium ${themeClasses.readability.heading}`}>Validation Rules</h4>
                  <button
                    onClick={addValidationRule}
                    className={`${themeClasses.button.primary} px-3 py-1 text-xs rounded transition-all duration-200`}
                  >
                    <i className="fas fa-plus mr-1"></i>Add Rule
                  </button>
                </div>

                <div className="space-y-3">
                  {(editingField.validation || []).map((rule, index) => (
                    <div key={index} className={`${themeClasses.card.base} p-4 border rounded-lg`}>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className={`block text-xs font-medium mb-1 ${themeClasses.readability.label}`}>
                            Rule Type
                          </label>
                          <select
                            value={rule.type}
                            onChange={(e) => updateValidationRule(index, { type: e.target.value as any })}
                            className="w-full px-2 py-1 form-input-theme rounded text-sm"
                          >
                            <option value="required">Required</option>
                            <option value="min">Minimum</option>
                            <option value="max">Maximum</option>
                            <option value="pattern">Pattern</option>
                            <option value="custom">Custom</option>
                          </select>
                        </div>

                        <div>
                          <label className={`block text-xs font-medium mb-1 ${themeClasses.readability.label}`}>
                            Value
                          </label>
                          <input
                            type="text"
                            value={rule.value || ''}
                            onChange={(e) => updateValidationRule(index, { value: e.target.value })}
                            className="w-full px-2 py-1 form-input-theme rounded text-sm"
                            placeholder="Rule value"
                          />
                        </div>

                        <div className="flex items-end">
                          <button
                            onClick={() => removeValidationRule(index)}
                            className="px-2 py-1 text-red-500 hover:text-red-700 transition-colors"
                          >
                            <i className="fas fa-trash text-sm"></i>
                          </button>
                        </div>
                      </div>

                      <div className="mt-2">
                        <label className={`block text-xs font-medium mb-1 ${themeClasses.readability.label}`}>
                          Error Message
                        </label>
                        <input
                          type="text"
                          value={rule.message}
                          onChange={(e) => updateValidationRule(index, { message: e.target.value })}
                          className="w-full px-2 py-1 form-input-theme rounded text-sm"
                          placeholder="Error message to display"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {(editingField.validation || []).length === 0 && (
                  <div className={`text-center py-8 ${themeClasses.text.muted}`}>
                    <i className="fas fa-shield-alt text-2xl mb-2"></i>
                    <p>No validation rules configured</p>
                    <p className="text-sm">Add validation rules to ensure data quality</p>
                  </div>
                )}
              </div>
            )}

            {/* Styling Tab */}
            {activeTab === 'styling' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Field Width (%)
                    </label>
                    <input
                      type="number"
                      min="10"
                      max="100"
                      value={editingField.width || 100}
                      onChange={(e) => setEditingField(prev => ({ ...prev, width: parseInt(e.target.value) }))}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${themeClasses.readability.label}`}>
                      Column Span
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="12"
                      value={editingField.colSpan || 1}
                      onChange={(e) => setEditingField(prev => ({ ...prev, colSpan: parseInt(e.target.value) }))}
                      className="block w-full px-3 py-2 form-input-theme rounded-md"
                    />
                  </div>
                </div>

                <div className={`p-4 rounded-md ${themeClasses.bg.secondary} border-l-4 border-blue-500`}>
                  <div className="flex">
                    <i className="fas fa-info-circle text-blue-500 mt-0.5 mr-3"></i>
                    <div>
                      <h4 className={`text-sm font-medium ${themeClasses.text.primary} mb-1`}>Styling Options</h4>
                      <p className={`text-sm ${themeClasses.text.secondary}`}>
                        Advanced styling options including custom CSS classes and inline styles will be available in future updates.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Advanced Tab */}
            {activeTab === 'advanced' && (
              <div className="space-y-4">
                <div className={`p-4 rounded-md ${themeClasses.bg.secondary} border-l-4 border-yellow-500`}>
                  <div className="flex">
                    <i className="fas fa-cogs text-yellow-500 mt-0.5 mr-3"></i>
                    <div>
                      <h4 className={`text-sm font-medium ${themeClasses.text.primary} mb-1`}>Advanced Features</h4>
                      <p className={`text-sm ${themeClasses.text.secondary}`}>
                        Conditional logic, USDA compliance settings, and advanced field behaviors will be implemented in future updates.
                      </p>
                    </div>
                  </div>
                </div>

                {editingField.isCriticalControlPoint && (
                  <div className={`${themeClasses.card.base} p-4 border rounded-lg border-red-200`}>
                    <h4 className={`text-sm font-medium ${themeClasses.text.primary} mb-3`}>
                      <i className="fas fa-exclamation-triangle text-red-500 mr-2"></i>
                      Critical Control Point Configuration
                    </h4>
                    <div className="space-y-3">
                      <div>
                        <label className={`block text-xs font-medium mb-1 ${themeClasses.readability.label}`}>
                          CCP Type
                        </label>
                        <select className="w-full px-2 py-1 form-input-theme rounded text-sm">
                          <option value="temperature">Temperature</option>
                          <option value="ph">pH Level</option>
                          <option value="time">Time</option>
                          <option value="visual">Visual Inspection</option>
                          <option value="chemical">Chemical</option>
                          <option value="biological">Biological</option>
                        </select>
                      </div>
                      <div>
                        <label className={`block text-xs font-medium mb-1 ${themeClasses.readability.label}`}>
                          USDA Regulation Reference
                        </label>
                        <input
                          type="text"
                          className="w-full px-2 py-1 form-input-theme rounded text-sm"
                          placeholder="e.g., 9 CFR 417.2"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={onClose}
              className={`px-4 py-2 ${themeClasses.button.secondary} rounded-md text-sm font-medium transition-all duration-200`}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className={`px-4 py-2 ${themeClasses.button.primary} rounded-md text-sm font-medium transition-all duration-200`}
            >
              <i className="fas fa-save mr-2"></i>
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FieldConfigurator;
