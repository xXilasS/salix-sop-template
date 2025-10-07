import React, { useState, useEffect } from 'react';
import { SOPTemplate, Section, Field, FieldOption, ValidationRule } from '../types/sop.types';
import { themeClasses } from '../utils/themeClasses';

interface TemplateBuilderProps {
  template: SOPTemplate;
  onSave: (template: SOPTemplate) => void;
  onClose: () => void;
}

interface FieldLibraryItem {
  type: string;
  label: string;
  icon: string;
  category: 'basic' | 'specialized' | 'layout' | 'compliance';
  description: string;
}

const TemplateBuilder: React.FC<TemplateBuilderProps> = ({ template, onSave, onClose }) => {
  // Initialize template with proper defaults
  const [builderTemplate, setBuilderTemplate] = useState<SOPTemplate>({
    ...template,
    sections: template.sections || []
  });
  const [selectedSection, setSelectedSection] = useState<Section | null>(null);
  const [selectedField, setSelectedField] = useState<Field | null>(null);
  const [activeTab, setActiveTab] = useState<'design' | 'preview'>('design');
  const [draggedField, setDraggedField] = useState<FieldLibraryItem | null>(null);
  const [dragOverSection, setDragOverSection] = useState<string | null>(null);

  // Field Library Configuration
  const fieldLibrary: FieldLibraryItem[] = [
    // Basic Fields
    { type: 'text', label: 'Text Input', icon: 'fas fa-font', category: 'basic', description: 'Single line text input' },
    { type: 'textarea', label: 'Text Area', icon: 'fas fa-align-left', category: 'basic', description: 'Multi-line text input' },
    { type: 'number', label: 'Number', icon: 'fas fa-hashtag', category: 'basic', description: 'Numeric input field' },
    { type: 'date', label: 'Date', icon: 'fas fa-calendar', category: 'basic', description: 'Date picker input' },
    { type: 'time', label: 'Time', icon: 'fas fa-clock', category: 'basic', description: 'Time picker input' },
    { type: 'select', label: 'Dropdown', icon: 'fas fa-chevron-down', category: 'basic', description: 'Dropdown selection' },
    { type: 'checkbox', label: 'Checkbox', icon: 'fas fa-check-square', category: 'basic', description: 'Checkbox input' },
    { type: 'radio', label: 'Radio Buttons', icon: 'fas fa-dot-circle', category: 'basic', description: 'Radio button group' },
    
    // Specialized SOP Fields
    { type: 'temperature', label: 'Temperature', icon: 'fas fa-thermometer-half', category: 'specialized', description: 'Temperature measurement field' },
    { type: 'weight', label: 'Weight', icon: 'fas fa-weight', category: 'specialized', description: 'Weight measurement field' },
    { type: 'initials', label: 'Initials', icon: 'fas fa-signature', category: 'specialized', description: 'Employee initials field' },
    { type: 'signature', label: 'Signature', icon: 'fas fa-pen-fancy', category: 'specialized', description: 'Digital signature field' },
    { type: 'yesno', label: 'Yes/No', icon: 'fas fa-question-circle', category: 'specialized', description: 'Yes/No selection' },
    { type: 'passfail', label: 'Pass/Fail', icon: 'fas fa-check-circle', category: 'specialized', description: 'Pass/Fail evaluation' },
    { type: 'lotNumber', label: 'Lot Number', icon: 'fas fa-barcode', category: 'specialized', description: 'Product lot number' },
    { type: 'species', label: 'Species', icon: 'fas fa-fish', category: 'specialized', description: 'Animal species selection' },
    { type: 'fileUpload', label: 'File Upload', icon: 'fas fa-upload', category: 'specialized', description: 'File attachment field' },
    
    // Layout Elements
    { type: 'heading', label: 'Heading', icon: 'fas fa-heading', category: 'layout', description: 'Section heading text' },
    { type: 'divider', label: 'Divider', icon: 'fas fa-minus', category: 'layout', description: 'Visual section divider' },
    { type: 'table', label: 'Data Table', icon: 'fas fa-table', category: 'layout', description: 'Structured data table' },
  ];

  // Update template when prop changes
  useEffect(() => {
    setBuilderTemplate({
      ...template,
      sections: template.sections || []
    });
  }, [template]);

  // Add new section
  const addSection = () => {
    const newSection: Section = {
      _id: `section_${Date.now()}`,
      title: 'New Section',
      description: '',
      layout: 'standard',
      fields: []
    };
    
    setBuilderTemplate(prev => ({
      ...prev,
      sections: [...(prev.sections || []), newSection]
    }));
    setSelectedSection(newSection);
  };

  // Remove section
  const removeSection = (sectionId: string) => {
    setBuilderTemplate(prev => ({
      ...prev,
      sections: (prev.sections || []).filter(s => s._id !== sectionId)
    }));
    if (selectedSection?._id === sectionId) {
      setSelectedSection(null);
    }
  };

  // Update section
  const updateSection = (sectionId: string, updates: Partial<Section>) => {
    setBuilderTemplate(prev => ({
      ...prev,
      sections: (prev.sections || []).map(s =>
        s._id === sectionId ? { ...s, ...updates } : s
      )
    }));
    
    if (selectedSection?._id === sectionId) {
      setSelectedSection(prev => prev ? { ...prev, ...updates } : null);
    }
  };

  // Add field to section
  const addFieldToSection = (sectionId: string, fieldType: string) => {
    const newField: Field = {
      _id: `field_${Date.now()}`,
      name: `field_${Date.now()}`,
      label: `New ${fieldType.charAt(0).toUpperCase() + fieldType.slice(1)} Field`,
      type: fieldType as any,
      required: false,
      width: 100
    };

    setBuilderTemplate(prev => ({
      ...prev,
      sections: (prev.sections || []).map(s =>
        s._id === sectionId
          ? { ...s, fields: [...(s.fields || []), newField] }
          : s
      )
    }));
  };

  // Handle drag start
  const handleDragStart = (e: React.DragEvent, fieldItem: FieldLibraryItem) => {
    setDraggedField(fieldItem);
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('text/plain', fieldItem.type);

    // Add visual feedback
    const dragImage = e.currentTarget.cloneNode(true) as HTMLElement;
    dragImage.style.transform = 'rotate(5deg)';
    dragImage.style.opacity = '0.8';
    e.dataTransfer.setDragImage(dragImage, 0, 0);
  };

  // Handle drop on section
  const handleDropOnSection = (e: React.DragEvent, sectionId: string) => {
    e.preventDefault();
    setDragOverSection(null);

    if (draggedField) {
      addFieldToSection(sectionId, draggedField.type);
      setDraggedField(null);

      // Show success feedback
      const section = builderTemplate.sections?.find(s => s._id === sectionId);
      if (section) {
        console.log(`Added ${draggedField.label} to section: ${section.title}`);
      }
    }
  };

  // Handle drag over
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  // Handle drag enter
  const handleDragEnter = (e: React.DragEvent, sectionId: string) => {
    e.preventDefault();
    setDragOverSection(sectionId);
  };

  // Handle drag leave
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    // Only clear if we're leaving the section entirely
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDragOverSection(null);
    }
  };

  // Save template
  const handleSave = () => {
    onSave(builderTemplate);
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-hidden z-50">
      <div className={`h-full w-full ${themeClasses.bg.card} flex flex-col`}>
        {/* Header */}
        <div className={`${themeClasses.border.light} border-b px-6 py-4 flex items-center justify-between`}>
          <div className="flex items-center space-x-4">
            <h2 className={`text-xl font-semibold ${themeClasses.text.primary}`}>
              Template Builder: {template.title}
            </h2>
            <div className="flex space-x-2">
              <button
                onClick={() => setActiveTab('design')}
                className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                  activeTab === 'design' 
                    ? themeClasses.button.primary 
                    : themeClasses.button.secondary
                }`}
              >
                <i className="fas fa-edit mr-2"></i>Design
              </button>
              <button
                onClick={() => setActiveTab('preview')}
                className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                  activeTab === 'preview' 
                    ? themeClasses.button.primary 
                    : themeClasses.button.secondary
                }`}
              >
                <i className="fas fa-eye mr-2"></i>Preview
              </button>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleSave}
              className={`${themeClasses.button.primary} px-4 py-2 rounded text-sm font-medium transition-all duration-200`}
            >
              <i className="fas fa-save mr-2"></i>Save Template
            </button>
            <button
              onClick={onClose}
              className={`${themeClasses.text.secondary} hover:${themeClasses.text.primary} transition-colors`}
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {activeTab === 'design' ? (
            <>
              {/* Field Library Sidebar */}
              <div className={`w-80 ${themeClasses.bg.secondary} ${themeClasses.border.light} border-r overflow-y-auto`}>
                <div className="p-4">
                  <h3 className={`text-lg font-medium ${themeClasses.text.primary} mb-4`}>Field Library</h3>
                  
                  {/* Field Categories */}
                  {['basic', 'specialized', 'layout'].map(category => (
                    <div key={category} className="mb-6">
                      <h4 className={`text-sm font-medium ${themeClasses.text.secondary} uppercase tracking-wide mb-3`}>
                        {category.charAt(0).toUpperCase() + category.slice(1)} Fields
                      </h4>
                      <div className="space-y-2">
                        {fieldLibrary.filter(field => field.category === category).map(field => (
                          <div
                            key={field.type}
                            draggable
                            onDragStart={(e) => handleDragStart(e, field)}
                            className={`${themeClasses.card.base} ${themeClasses.card.hover} p-3 cursor-move transition-all duration-200 hover:scale-105 active:scale-95 active:rotate-2 select-none`}
                            title={`Drag to add ${field.label} to a section`}
                          >
                            <div className="flex items-center space-x-3">
                              <i className={`${field.icon} ${themeClasses.text.primary} text-lg`}></i>
                              <div className="flex-1">
                                <div className={`font-medium ${themeClasses.text.primary} text-sm`}>
                                  {field.label}
                                </div>
                                <div className={`text-xs ${themeClasses.text.muted}`}>
                                  {field.description}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Template Canvas */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="max-w-4xl mx-auto">
                  {/* Add Section Button */}
                  <div className="mb-6">
                    <button
                      onClick={addSection}
                      className={`${themeClasses.button.primary} px-4 py-2 rounded text-sm font-medium transition-all duration-200`}
                    >
                      <i className="fas fa-plus mr-2"></i>Add Section
                    </button>
                  </div>

                  {/* Sections */}
                  <div className="space-y-6">
                    {(!builderTemplate.sections || builderTemplate.sections.length === 0) && (
                      <div className={`${themeClasses.card.base} border-2 border-dashed border-gray-300 p-12 text-center rounded-lg`}>
                        <div className={`${themeClasses.text.muted} mb-4`}>
                          <i className="fas fa-layer-group text-4xl mb-4"></i>
                          <h3 className="text-lg font-medium mb-2">No sections yet</h3>
                          <p>Click "Add Section" above to create your first template section, then drag fields from the library to build your form.</p>
                        </div>
                      </div>
                    )}
                    {builderTemplate.sections?.map((section, index) => (
                      <div
                        key={section._id}
                        onDrop={(e) => handleDropOnSection(e, section._id!)}
                        onDragOver={handleDragOver}
                        onDragEnter={(e) => handleDragEnter(e, section._id!)}
                        onDragLeave={handleDragLeave}
                        className={`${themeClasses.card.base} ${themeClasses.border.default} border-2 border-dashed transition-all duration-200 p-6 rounded-lg ${
                          dragOverSection === section._id
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 shadow-lg scale-[1.02]'
                            : draggedField
                              ? 'border-gray-400 hover:border-blue-400'
                              : 'border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        {/* Section Header */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex-1 flex items-center space-x-3">
                            <input
                              type="text"
                              value={section.title}
                              onChange={(e) => updateSection(section._id!, { title: e.target.value })}
                              className={`text-lg font-semibold ${themeClasses.text.primary} bg-transparent border-none outline-none focus:bg-white focus:border focus:border-blue-300 rounded px-2 py-1`}
                              placeholder="Section Title"
                            />
                            <span className={`text-sm px-2 py-1 rounded-full ${themeClasses.badge.neutral}`}>
                              {section.fields.length} field{section.fields.length !== 1 ? 's' : ''}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => setSelectedSection(section)}
                              className={`${themeClasses.button.secondary} px-3 py-1 text-xs rounded transition-all duration-200`}
                            >
                              <i className="fas fa-cog mr-1"></i>Configure
                            </button>
                            <button
                              onClick={() => removeSection(section._id!)}
                              className="px-3 py-1 text-xs rounded bg-red-100 text-red-700 hover:bg-red-200 transition-all duration-200"
                            >
                              <i className="fas fa-trash mr-1"></i>Remove
                            </button>
                          </div>
                        </div>

                        {/* Section Fields */}
                        <div className="min-h-24 space-y-3">
                          {section.fields.length === 0 ? (
                            <div className={`text-center py-8 transition-all duration-200 ${
                              dragOverSection === section._id
                                ? `${themeClasses.text.primary} scale-105`
                                : themeClasses.text.muted
                            }`}>
                              <i className={`${
                                dragOverSection === section._id
                                  ? 'fas fa-hand-point-down text-blue-500 animate-bounce'
                                  : 'fas fa-mouse-pointer'
                              } text-2xl mb-2`}></i>
                              <p>{
                                dragOverSection === section._id
                                  ? 'Drop here to add field'
                                  : 'Drag fields from the library to add them to this section'
                              }</p>
                            </div>
                          ) : (
                            section.fields.map((field) => (
                              <div
                                key={field._id}
                                onClick={() => setSelectedField(field)}
                                className={`${themeClasses.card.base} p-3 cursor-pointer hover:shadow-md transition-all duration-200 border-l-4 border-blue-400`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <i className={`${fieldLibrary.find(f => f.type === field.type)?.icon} ${themeClasses.text.primary}`}></i>
                                    <div>
                                      <div className={`font-medium ${themeClasses.text.primary}`}>{field.label}</div>
                                      <div className={`text-xs ${themeClasses.text.muted}`}>
                                        {field.type} {field.required && '• Required'}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <button className={`${themeClasses.text.secondary} hover:${themeClasses.text.primary} transition-colors`}>
                                      <i className="fas fa-edit"></i>
                                    </button>
                                    <button className="text-red-500 hover:text-red-700 transition-colors">
                                      <i className="fas fa-trash"></i>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Empty State */}
                  {(!builderTemplate.sections || builderTemplate.sections.length === 0) && (
                    <div className={`text-center py-16 ${themeClasses.text.muted}`}>
                      <i className="fas fa-plus-circle text-4xl mb-4"></i>
                      <h3 className="text-lg font-medium mb-2">Start Building Your Template</h3>
                      <p className="mb-4">Add your first section to begin creating your SOP template</p>
                      <button
                        onClick={addSection}
                        className={`${themeClasses.button.primary} px-6 py-3 rounded text-sm font-medium transition-all duration-200`}
                      >
                        <i className="fas fa-plus mr-2"></i>Add First Section
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            /* Preview Tab */
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-4xl mx-auto">
                <div className={`${themeClasses.card.base} p-6`}>
                  <h3 className={`text-xl font-semibold ${themeClasses.text.primary} mb-6`}>Template Preview</h3>
                  <div className={`${themeClasses.text.muted} text-center py-16`}>
                    <i className="fas fa-eye text-4xl mb-4"></i>
                    <p>Live preview will be implemented here</p>
                    <p className="text-sm mt-2">This will show how the template appears to end users</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TemplateBuilder;
