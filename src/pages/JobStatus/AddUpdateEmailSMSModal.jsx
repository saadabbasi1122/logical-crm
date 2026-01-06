import React, { useState, useEffect, useMemo } from "react";
import { toast } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import { Mail, MessageSquare, Search, Eye } from "lucide-react";
import * as Yup from "yup";
import api from "../../lib/api";
import ViewEmailSmSTemplateModal from "./ViewEmailSmSTemplateModal";

export default function AddUpdateEmailSMSModal({
  isOpen,
  onClose,
  onSuccess,
  jobStatus,
  type = "email", // "email" or "sms"
  smsTemplates = [], // SMS templates passed from parent
  emailTemplates = [], // Email templates passed from parent
}) {
  const [formData, setFormData] = useState({
    email_template_ids: [], // Array of selected Email template IDs
    sms_template_ids: [], // Array of selected SMS template IDs
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [loadingMappings, setLoadingMappings] = useState(false);
  const [existingMappingId, setExistingMappingId] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedTemplateForView, setSelectedTemplateForView] = useState(null);

  const validationSchema = Yup.object({
    email_template_ids:
      type === "email"
        ? Yup.array()
            .min(1, "At least one Email template must be selected")
            .required("Email templates are required")
        : Yup.array(),
    sms_template_ids:
      type === "sms"
        ? Yup.array()
            .min(1, "At least one SMS template must be selected")
            .required("SMS templates are required")
        : Yup.array(),
  });

  // Fetch existing mappings and pre-select templates when modal opens
  useEffect(() => {
    if (isOpen && jobStatus?._id) {
      fetchExistingMappings();
    } else if (isOpen) {
      resetForm();
    }
  }, [isOpen, type, jobStatus?._id]);

  // Fetch existing mappings for the current job status
  const fetchExistingMappings = async () => {
    if (!jobStatus?._id) return;

    setLoadingMappings(true);
    try {
      const endpoint =
        type === "email"
          ? "job_helpers/jobstatus_email_mapping/getAll"
          : "job_helpers/jobstatus_sms_mapping/getAll";

      const response = await api.post(endpoint, {
        is_active: "true",
      });

      if (response.status === 200 || response.status === 201) {
        const mappingsData = response?.data?.data?.mappings || [];

        // Find mapping that matches current job status
        const matchingMapping = mappingsData.find(
          (mapping) =>
            mapping.jobstatus_id?._id === jobStatus._id ||
            mapping.jobstatus_id === jobStatus._id
        );

        if (matchingMapping) {
          // Store the mapping ID for update
          setExistingMappingId(matchingMapping._id || matchingMapping.id);

          // Extract template IDs from the mapping
          const templateIds =
            matchingMapping[
              type === "email" ? "email_template_id" : "sms_template_id"
            ] || [];

          // Convert to array of IDs if templates are objects
          const ids = templateIds.map((template) =>
            typeof template === "string" ? template : template._id
          );

          // Pre-populate form data with existing template IDs
          const field =
            type === "email" ? "email_template_ids" : "sms_template_ids";
          setFormData((prev) => ({
            ...prev,
            [field]: ids,
          }));
        } else {
          // No existing mapping, reset form and clear mapping ID
          setExistingMappingId(null);
          resetForm();
        }
      } else {
        resetForm();
      }
    } catch (error) {
      console.error("Error fetching existing mappings:", error);
      // On error, just reset form (don't show error toast as it's not critical)
      resetForm();
    } finally {
      setLoadingMappings(false);
    }
  };

  // Get current templates based on type (ensure it's always an array)
  const templates = Array.isArray(
    type === "email" ? emailTemplates : smsTemplates
  )
    ? type === "email"
      ? emailTemplates
      : smsTemplates
    : [];
  const selectedIds =
    type === "email" ? formData.email_template_ids : formData.sms_template_ids;

  // Filter templates based on search
  const filteredTemplates = useMemo(() => {
    if (!searchText.trim()) return templates;
    const searchLower = searchText.toLowerCase();
    return templates.filter((template) => {
      const label =
        type === "email"
          ? template.subject ||
            template.title ||
            template.name ||
            template._id ||
            ""
          : template.title || template.name || template._id || "";
      return label.toLowerCase().includes(searchLower);
    });
  }, [templates, searchText, type]);

  // Handle template selection
  const handleTemplateToggle = (templateId) => {
    const field = type === "email" ? "email_template_ids" : "sms_template_ids";
    const currentIds = formData[field] || [];
    const newIds = currentIds.includes(templateId)
      ? currentIds.filter((id) => id !== templateId)
      : [...currentIds, templateId];

    setFormData((prev) => ({ ...prev, [field]: newIds }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  // Handle select all
  const handleSelectAll = () => {
    const field = type === "email" ? "email_template_ids" : "sms_template_ids";
    const allSelected = filteredTemplates.every((template) =>
      selectedIds.includes(template._id)
    );

    if (allSelected) {
      // Deselect all filtered templates
      const filteredIds = filteredTemplates.map((t) => t._id);
      setFormData((prev) => ({
        ...prev,
        [field]: (prev[field] || []).filter((id) => !filteredIds.includes(id)),
      }));
    } else {
      // Select all filtered templates
      const filteredIds = filteredTemplates.map((t) => t._id);
      setFormData((prev) => ({
        ...prev,
        [field]: [...new Set([...(prev[field] || []), ...filteredIds])],
      }));
    }
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await validationSchema.validate(formData, { abortEarly: false });
      setErrors({});

      if (type === "email") {
        // Email assignment - create or update jobstatus_email_mapping
        const payload = {
          job_status: jobStatus?.name || jobStatus?.slug || "",
          email_template_id: formData.email_template_ids, // Array of template IDs
          is_active: true,
        };

        let response;
        if (existingMappingId) {
          // Update existing mapping
          response = await api.put(
            `job_helpers/jobstatus_email_mapping/update/${existingMappingId}`,
            payload
          );
        } else {
          // Create new mapping
          payload.jobstatus_id = jobStatus?._id;
          response = await api.post(
            "job_helpers/jobstatus_email_mapping",
            payload
          );
        }

        if (response?.status === 200 || response?.status === 201) {
          toast.success(
            existingMappingId
              ? "Email templates updated successfully"
              : "Email templates assigned successfully"
          );
          onSuccess();
          onClose();
          resetForm();
        } else {
          toast.error("Failed to assign Email templates");
        }
      } else {
        // SMS assignment - create or update jobstatus_sms_mapping
        const payload = {
          job_status: jobStatus?.name || jobStatus?.slug || "",
          sms_template_id: formData.sms_template_ids, // Array of template IDs
          is_active: true,
        };

        let response;
        if (existingMappingId) {
          // Update existing mapping
          response = await api.put(
            `job_helpers/jobstatus_sms_mapping/update/${existingMappingId}`,
            payload
          );
        } else {
          // Create new mapping
          payload.jobstatus_id = jobStatus?._id;
          response = await api.post(
            "job_helpers/jobstatus_sms_mapping",
            payload
          );
        }

        if (response?.status === 200 || response?.status === 201) {
          toast.success(
            existingMappingId
              ? "SMS templates updated successfully"
              : "SMS templates assigned successfully"
          );
          onSuccess();
          onClose();
          resetForm();
        } else {
          toast.error("Failed to assign SMS templates");
        }
      }
    } catch (error) {
      if (error.inner) {
        const newErrors = {};
        error.inner.forEach((err) => {
          newErrors[err.path] = err.message;
        });
        setErrors(newErrors);
      } else {
        const apiMessage =
          error?.response?.data?.message ||
          (type === "email"
            ? "Failed to assign Email templates"
            : "Failed to assign SMS templates");
        toast.error(apiMessage);
        setErrors((prev) => ({ ...prev, general: apiMessage }));
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      email_template_ids: [],
      sms_template_ids: [],
    });
    setErrors({});
    setSearchText("");
    setExistingMappingId(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const submitButtonText = type === "email" ? "Assign Email" : "Assign SMS";

  const modalTitle = type === "email" ? "Email Assign" : "SMS Assign";
  const modalIcon = type === "email" ? Mail : MessageSquare;

  return (
    <Modal
      open={!isOpen}
      cancelButtonRef={null}
      handleModal={handleClose}
      handleModalSubmit={handleSubmit}
      isLoading={loading}
      modalType="save"
      saveButtonText={submitButtonText}
      className="max-w-2xl"
      title={
        <span className="flex items-center gap-2">
          {type === "email" ? (
            <Mail className="w-5 h-5" />
          ) : (
            <MessageSquare className="w-5 h-5" />
          )}{" "}
          {modalTitle}
        </span>
      }
    >
      {errors.general && (
        <div className="mt-3 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
          {errors.general}
        </div>
      )}

      {jobStatus?.name && (
        <p className="mt-2 mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
          Job Status:{" "}
          <span className="font-semibold text-primary">{jobStatus.name}</span>
        </p>
      )}

      <div className="space-y-4">
        {/* Label */}
        <div className="flex items-center justify-between">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            {type === "email" ? "Email Templates" : "SMS Templates"}
            <span className="text-red-500 ml-1">*</span>
          </label>
          {filteredTemplates.length > 0 && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {selectedIds.length} of {filteredTemplates.length} selected
            </span>
          )}
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder={`Search ${
              type === "email" ? "Email" : "SMS"
            } templates...`}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary dark:bg-gray-700 dark:text-white"
          />
        </div>

        {/* Select All */}
        {filteredTemplates.length > 0 && (
          <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
            <label className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={filteredTemplates.every((template) =>
                  selectedIds.includes(template._id)
                )}
                onChange={handleSelectAll}
                className="rounded border-gray-300 text-primary focus:ring-primary h-5 w-5"
              />
              <span className="ml-2 font-medium text-gray-700 dark:text-gray-300">
                Select All
              </span>
            </label>
          </div>
        )}

        {/* Templates List */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg max-h-[400px] overflow-y-auto">
          {loadingMappings ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              Loading existing assignments...
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              {searchText ? "No templates found" : "No templates available"}
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredTemplates.map((template) => {
                const templateId = template._id;
                const isSelected = selectedIds.includes(templateId);
                const label =
                  type === "email"
                    ? template.subject ||
                      template.title ||
                      template.name ||
                      template._id
                    : template.title || template.name || template._id;

                return (
                  <div
                    key={templateId}
                    className={`px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${
                      isSelected ? "bg-primary/5 dark:bg-primary/10" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <label className="flex items-center cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleTemplateToggle(templateId)}
                          className="rounded border-gray-300 text-primary focus:ring-primary h-5 w-5"
                        />
                        <span
                          className={`ml-3 text-sm ${
                            isSelected
                              ? "text-primary dark:text-primary-300 font-medium"
                              : "text-gray-700 dark:text-gray-300"
                          }`}
                        >
                          {label}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTemplateForView(template);
                          setShowViewModal(true);
                        }}
                        className="ml-2 flex-shrink-0 inline-flex items-center gap-1 px-2 py-1 bg-primary hover:bg-primary/90 text-white text-xs font-medium rounded-md transition-colors"
                        title={`View ${
                          type === "email" ? "Email" : "SMS"
                        } Template`}
                      >
                        <Eye className="w-3 h-3" />
                        View
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Error Message */}
        {(errors.email_template_ids || errors.sms_template_ids) && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
            {errors.email_template_ids || errors.sms_template_ids}
          </p>
        )}
      </div>

      {/* View Email/SMS Template Modal */}
      {showViewModal && selectedTemplateForView && (
        <ViewEmailSmSTemplateModal
          isOpen={showViewModal}
          onClose={() => {
            setShowViewModal(false);
            setSelectedTemplateForView(null);
          }}
          templateData={selectedTemplateForView}
          type={type}
        />
      )}
    </Modal>
  );
}
