import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import api from "../../lib/api";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import FormTextArea from "../../components/ui/FormTextArea";
import MultiSelectBox from "../../components/ui/MultiSelectBox";
import { getIndustryDrd } from "../../services/industryService";
import { Edit, Plus, Trash } from "lucide-react";
import * as Yup from "yup";

export default function AddUpdateSMSTemplate({
  isOpen,
  onClose,
  onSuccess,
  smsTemplateRecord,
  mode = "add", // "add" or "update"
}) {
  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    industries: [],
    structure: "",
    is_default: false,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [industries, setIndustries] = useState([]);
  const [loadingIndustries, setLoadingIndustries] = useState(false);
  const [loadingTemplate, setLoadingTemplate] = useState(false);

  const validationSchema = Yup.object({
    title: Yup.string().required("Title is required"),
    slug: Yup.string()
      .required("Slug is required")
      .matches(
        /^[a-z0-9_]+$/,
        "Slug must contain only lowercase letters, numbers, and underscores"
      ),
    structure: Yup.string().required("Structure is required"),
    industries: Yup.array()
      .min(1, "At least one industry is required")
      .required("Industries is required"),
  });

  // Fetch industries when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchIndustries();
    }
  }, [isOpen]);

  // Fetch industries list
  const fetchIndustries = async () => {
    setLoadingIndustries(true);
    try {
      const res = await getIndustryDrd();
      if (res.status === 200 && res.data?.success) {
        const industriesList =
          res.data?.data?.industries || res.data?.data || [];
        setIndustries(industriesList);
      } else {
        toast.error("Failed to fetch industries");
      }
    } catch (error) {
      console.error("Error fetching industries:", error);
      const errorMessage =
        error?.response?.data?.message || "Failed to fetch industries";
      toast.error(errorMessage);
    } finally {
      setLoadingIndustries(false);
    }
  };

  // Fetch SMS template by ID when in update mode
  const fetchSMSTemplateById = async (id) => {
    if (!id) return;

    setLoadingTemplate(true);
    try {
      const response = await api.get(`job_helpers/sms_template/view/${id}`);
      if (response.status === 200 || response.status === 201) {
        const templateData = response?.data?.data || response?.data;
        // Transform industries from array of objects to array of IDs
        const industryIds = templateData.industries
          ? templateData.industries.map((industry) =>
              typeof industry === "object" && industry !== null
                ? industry._id || industry.id
                : industry
            )
          : [];
        setFormData({
          title: templateData.title || "",
          slug: templateData.slug || "",
          industries: industryIds,
          structure: templateData.structure || "",
          is_default: templateData.is_default || false,
        });
      } else {
        toast.error("Failed to fetch SMS template data");
      }
    } catch (error) {
      const errorMessage =
        error?.response?.data?.message ||
        "Failed to fetch SMS template data. Please try again.";
      toast.error(errorMessage);
    } finally {
      setLoadingTemplate(false);
    }
  };

  useEffect(() => {
    if (mode === "update" && smsTemplateRecord && isOpen) {
      // Get the ID from smsTemplateRecord (could be _id or id)
      const recordId = smsTemplateRecord._id || smsTemplateRecord.id;

      if (recordId) {
        // Fetch fresh data from API
        fetchSMSTemplateById(recordId);
      } else {
        // Fallback to using smsTemplateRecord data directly if no ID
        // Transform industries from array of objects to array of IDs
        const industryIds = smsTemplateRecord.industries
          ? smsTemplateRecord.industries.map((industry) =>
              typeof industry === "object" && industry !== null
                ? industry._id || industry.id
                : industry
            )
          : [];
        setFormData({
          title: smsTemplateRecord.title || "",
          slug: smsTemplateRecord.slug || "",
          industries: industryIds,
          structure: smsTemplateRecord.structure || "",
          is_default: smsTemplateRecord.is_default || false,
        });
      }
    } else if (mode === "add" && isOpen) {
      resetForm();
    }
  }, [smsTemplateRecord, isOpen, mode]);

  const resetForm = () => {
    setFormData({
      title: "",
      slug: "",
      industries: [],
      structure: "",
      is_default: false,
    });
    setErrors({});
  };

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSlugChange = (e) => {
    const value = e.target.value.toLowerCase().replace(/\s+/g, "_");
    setFormData((prev) => ({ ...prev, slug: value }));
    if (errors.slug) {
      setErrors((prev) => ({ ...prev, slug: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Collect all validation errors
    const allErrors = {};

    try {
      // Validate form with Yup
      try {
        await validationSchema.validate(formData, { abortEarly: false });
      } catch (yupError) {
        if (yupError.name === "ValidationError") {
          yupError.inner.forEach((err) => {
            allErrors[err.path] = err.message;
          });
        }
      }

      // Step 3: If there are any errors, show them all and stop
      if (Object.keys(allErrors).length > 0) {
        setErrors(allErrors);
        setLoading(false);
        // Scroll to first error
        const firstErrorField = Object.keys(allErrors)[0];
        const errorElement = document.querySelector(
          `[name="${firstErrorField}"]`
        );
        if (errorElement) {
          errorElement.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        // Prevent form submission and modal closing
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Prepare payload matching API structure
      // Ensure industries are always an array of strings (IDs)
      const industryIds = (formData.industries || []).map((industry) =>
        typeof industry === "object" && industry !== null
          ? industry._id || industry.id
          : String(industry)
      );

      const payload = {
        title: formData.title,
        slug: formData.slug,
        industries: industryIds,
        structure: formData.structure,
        is_default: formData.is_default,
      };

      if (mode === "add") {
        // Create SMS template
        const response = await api.post(
          "job_helpers/sms_template/add",
          payload
        );

        if (response.status === 200 || response.status === 201) {
          toast.success(
            response?.data?.message || "SMS template created successfully"
          );
          setLoading(false);
          onSuccess();
          handleClose();
        } else {
          toast.error(
            response?.data?.message || "Failed to create SMS template"
          );
          setLoading(false);
          // Don't close modal on error
        }
      } else {
        // Update SMS template
        const recordId = smsTemplateRecord?._id || smsTemplateRecord?.id;

        if (!recordId) {
          toast.error("SMS template ID is missing. Cannot update.");
          setLoading(false);
          return;
        }

        const response = await api.put(
          `job_helpers/sms_template/update/${recordId}`,
          payload
        );

        if (response.status === 200 || response.status === 201) {
          toast.success(
            response?.data?.message || "SMS template updated successfully"
          );
          setLoading(false);
          onSuccess();
          handleClose();
        } else {
          toast.error(
            response?.data?.message || "Failed to update SMS template"
          );
          setLoading(false);
          // Don't close modal on error
        }
      }
    } catch (err) {
      // This catch block handles API errors, not validation errors
      // Validation errors are already handled above
      setLoading(false);
      if (err.name === "ValidationError") {
        // This shouldn't happen as we catch Yup errors above, but just in case
        const yupErrors = Object.fromEntries(
          err.inner.map(({ path, message }) => [path, message])
        );
        setErrors({ ...allErrors, ...yupErrors });
        // Prevent form submission and modal closing
        e.preventDefault();
        e.stopPropagation();
        return false;
      } else {
        // Handle API errors
        const apiErrors = err.response?.data;
        const apiErrorObj = {};

        // Handle error array format (like {message: "Validation failed", error: [{field: "error"}]})
        if (apiErrors?.error && Array.isArray(apiErrors.error)) {
          // Extract field-specific errors
          apiErrors.error.forEach((err) => {
            if (typeof err === "object") {
              Object.entries(err).forEach(([field, msg]) => {
                apiErrorObj[field] = msg;
              });
            } else if (typeof err === "string") {
              // General error string
              if (!apiErrorObj.general) {
                apiErrorObj.general = err;
              }
            }
          });

          // Build error messages for toast
          const errorMessages = Object.values(apiErrorObj)
            .filter((msg, index, arr) => arr.indexOf(msg) === index) // Remove duplicates
            .join(", ");

          // Show both message and error if both exist
          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!apiErrorObj.general) {
              apiErrorObj.general = combinedMessage;
            }
            setErrors(apiErrorObj);
            toast.error(combinedMessage);
          } else {
            if (!apiErrorObj.general && errorMessages) {
              apiErrorObj.general = errorMessages;
            }
            setErrors(apiErrorObj);
            toast.error(errorMessages);
          }
        }
        // Handle status error with errors array
        else if (apiErrors?.status === "error" && apiErrors.errors) {
          const errorMessages = Array.isArray(apiErrors.errors)
            ? apiErrors.errors.join(", ")
            : apiErrors.errors;

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            apiErrorObj.general = combinedMessage;
            setErrors(apiErrorObj);
            toast.error(combinedMessage);
          } else {
            apiErrorObj.general = errorMessages;
            setErrors(apiErrorObj);
            toast.error(errorMessages);
          }
        }
        // Handle error object format (like {message: "Validation failed", error: {field: "error"}})
        else if (
          apiErrors?.error &&
          typeof apiErrors.error === "object" &&
          !Array.isArray(apiErrors.error)
        ) {
          // Extract field-specific errors
          Object.entries(apiErrors.error).forEach(([field, msg]) => {
            apiErrorObj[field] = msg;
          });

          // Build error messages for toast
          const errorMessages = Object.values(apiErrorObj).join(", ");

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!apiErrorObj.general) {
              apiErrorObj.general = combinedMessage;
            }
            setErrors(apiErrorObj);
            toast.error(combinedMessage);
          } else {
            if (!apiErrorObj.general && errorMessages) {
              apiErrorObj.general = errorMessages;
            }
            setErrors(apiErrorObj);
            toast.error(errorMessages);
          }
        }
        // Handle simple message or error string
        else {
          const message =
            apiErrors?.message ||
            apiErrors?.error ||
            `Failed to ${mode === "add" ? "create" : "update"} SMS template`;
          apiErrorObj.general = message;
          setErrors(apiErrorObj);

          // If both message and error exist, show both
          if (apiErrors?.message && apiErrors?.error) {
            const errorText =
              typeof apiErrors.error === "string"
                ? apiErrors.error
                : JSON.stringify(apiErrors.error);
            toast.error(`${apiErrors.message}: ${errorText}`);
          } else {
            toast.error(message);
          }
        }
        // Prevent form submission and modal closing on API errors
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    }
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Modal
      open={!isOpen}
      cancelButtonRef={null}
      handleModal={handleClose}
      handleModalSubmit={handleSubmit}
      isLoading={loading || loadingTemplate}
      modalType={mode === "update" ? "edit" : "create"}
      saveButtonText={
        mode === "update" ? "Update SMS Template" : "Create SMS Template"
      }
      className="max-w-6xl"
      title={
        mode === "update" ? (
          <span className="flex items-center gap-2">
            <Edit className="w-5 h-5 flex-shrink-0" />
            <span className="truncate">Update SMS Template</span>
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Plus className="w-5 h-5 flex-shrink-0" />
            <span className="truncate">Create New SMS Template</span>
          </span>
        )
      }
    >
      {errors?.general && (
        <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
          {errors.general}
        </div>
      )}

      {mode === "update" && (formData.title || smsTemplateRecord?.title) && (
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
          Editing: {formData.title || smsTemplateRecord?.title}
        </p>
      )}

      <div className="space-y-4 sm:space-y-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Basic Information */}
        <div className="">
          <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white mb-3 sm:mb-4">
            Basic Information
          </h4>
          <div className="space-y-4 flex flex-col">
            <div>
              <FormTextInput
                name="title"
                label="Title"
                required
                errors={errors}
                value={formData.title || ""}
                onChange={handleChange("title")}
                placeholder="Enter SMS title"
              />
            </div>

            <div>
              <FormTextInput
                name="slug"
                label="Slug"
                required
                errors={errors}
                value={formData.slug || ""}
                onChange={handleSlugChange}
                placeholder="e.g., welcome_sms"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Lowercase letters, numbers, and underscores only
              </p>
            </div>

            <div>
              <MultiSelectBox
                label="Industries"
                required
                options={industries || []}
                optionLabel="name"
                optionValue="_id"
                selectedData={formData.industries || []}
                onChange={(selectedIndustryIds) => {
                  setFormData({
                    ...formData,
                    industries: selectedIndustryIds,
                  });
                  if (errors.industries) {
                    setErrors({ ...errors, industries: undefined });
                  }
                }}
                selectLabel="Select industries"
                placeholder="Search industries..."
                selectAllLabel={true}
                error={errors.industries}
              />
              {errors.industries && (
                <p className="mt-1 text-sm text-red-600">{errors.industries}</p>
              )}
            </div>

            <div>
              <label className="flex items-center gap-2 mb-1">
                <input
                  type="checkbox"
                  checked={formData.is_default}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      is_default: e.target.checked,
                    })
                  }
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Is Default
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* SMS Structure */}
        <div>
          <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white mb-3 sm:mb-4">
            SMS Structure
          </h4>
          <div>
            <FormTextArea
              name="structure"
              label="SMS Structure"
              required
              errors={errors}
              value={formData.structure || ""}
              onChange={handleChange("structure")}
              placeholder="Enter SMS structure. Use variables like {{name}}, {{phone}}, etc."
              rows={10}
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Use variables like {"{{name}}"}, {"{{phone}}"}, {"{{date}}"} for
              dynamic content
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
