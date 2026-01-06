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
import { validateEmail, EMAIL_REGEX } from "../../utils/emailValidation";

export default function AddUpdateEmailTemplate({
  isOpen,
  onClose,
  onSuccess,
  emailTemplateRecord,
  mode = "add", // "add" or "update"
}) {
  const [formData, setFormData] = useState({
    subject: "",
    slug: "",
    industries: [],
    structure: "",
    is_default: false,
    bcc_email: [],
    cc_email: [],
    notification_allow: true,
    from_email: "",
    to_email: [],
    email_attachment_ids: null,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [industries, setIndustries] = useState([]);
  const [loadingIndustries, setLoadingIndustries] = useState(false);
  const [loadingTemplate, setLoadingTemplate] = useState(false);

  const validationSchema = Yup.object({
    subject: Yup.string().required("Subject is required"),
    slug: Yup.string()
      .required("Slug is required")
      .matches(
        /^[a-z0-9_]+$/,
        "Slug must contain only lowercase letters, numbers, and underscores"
      ),
    structure: Yup.string().required("Structure is required"),
    from_email: Yup.string()
      .required("From email is required")
      .test(
        "valid-email",
        "Invalid email format. Must include a valid domain (e.g., example@gmail.com, info@company.com)",
        function (value) {
          if (!value) return true; // required check is handled above
          const error = validateEmail(value, false);
          return error === null; // Return true if valid (no error)
        }
      ),
    industries: Yup.array()
      .min(1, "At least one industry is required")
      .required("Industries is required"),
    to_email: Yup.array()
      .of(
        Yup.string().test(
          "valid-email",
          "Invalid email format. Must include a valid domain (e.g., example@gmail.com, info@company.com)",
          function (value) {
            if (!value || !value.trim()) return true; // Empty values are handled by the array test
            const error = validateEmail(value, false);
            return error === null; // Return true if valid (no error)
          }
        )
      )
      .test(
        "at-least-one-email",
        "At least one recipient email is required",
        function (emails) {
          if (!emails || emails.length === 0) return false;
          const validEmails = emails.filter((email) => email && email.trim());
          return validEmails.length > 0;
        }
      )
      .required("To email is required"),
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

  // Fetch email template by ID when in update mode
  const fetchEmailTemplateById = async (id) => {
    if (!id) return;

    setLoadingTemplate(true);
    try {
      const response = await api.get(`job_helpers/email_template/view/${id}`);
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
          subject: templateData.subject || "",
          slug: templateData.slug || "",
          industries: industryIds,
          structure: templateData.structure || "",
          is_default: templateData.is_default || false,
          bcc_email:
            templateData.bcc_email && templateData.bcc_email.length > 0
              ? templateData.bcc_email
              : [],
          cc_email:
            templateData.cc_email && templateData.cc_email.length > 0
              ? templateData.cc_email
              : [],
          notification_allow: templateData.notification_allow !== false,
          from_email: templateData.from_email || "",
          to_email:
            templateData.to_email && templateData.to_email.length > 0
              ? templateData.to_email
              : [""],
          email_attachment_ids: templateData.email_attachment_ids || null,
        });
      } else {
        toast.error("Failed to fetch email template data");
      }
    } catch (error) {
      const errorMessage =
        error?.response?.data?.message ||
        "Failed to fetch email template data. Please try again.";
      toast.error(errorMessage);
    } finally {
      setLoadingTemplate(false);
    }
  };

  useEffect(() => {
    if (mode === "update" && emailTemplateRecord && isOpen) {
      // Get the ID from emailTemplateRecord (could be _id or id)
      const recordId = emailTemplateRecord._id || emailTemplateRecord.id;

      if (recordId) {
        // Fetch fresh data from API
        fetchEmailTemplateById(recordId);
      } else {
        // Fallback to using emailTemplateRecord data directly if no ID
        // Transform industries from array of objects to array of IDs
        const industryIds = emailTemplateRecord.industries
          ? emailTemplateRecord.industries.map((industry) =>
              typeof industry === "object" && industry !== null
                ? industry._id || industry.id
                : industry
            )
          : [];
        setFormData({
          subject: emailTemplateRecord.subject || "",
          slug: emailTemplateRecord.slug || "",
          industries: industryIds,
          structure: emailTemplateRecord.structure || "",
          is_default: emailTemplateRecord.is_default || false,
          bcc_email:
            emailTemplateRecord.bcc_email &&
            emailTemplateRecord.bcc_email.length > 0
              ? emailTemplateRecord.bcc_email
              : [],
          cc_email:
            emailTemplateRecord.cc_email &&
            emailTemplateRecord.cc_email.length > 0
              ? emailTemplateRecord.cc_email
              : [],
          notification_allow: emailTemplateRecord.notification_allow !== false,
          from_email: emailTemplateRecord.from_email || "",
          to_email:
            emailTemplateRecord.to_email &&
            emailTemplateRecord.to_email.length > 0
              ? emailTemplateRecord.to_email
              : [""],
          email_attachment_ids:
            emailTemplateRecord.email_attachment_ids || null,
        });
      }
    } else if (mode === "add" && isOpen) {
      resetForm();
    }
  }, [emailTemplateRecord, isOpen, mode]);

  const resetForm = () => {
    setFormData({
      subject: "",
      slug: "",
      industries: [],
      structure: "",
      is_default: false,
      bcc_email: [],
      cc_email: [],
      notification_allow: true,
      from_email: "",
      to_email: [""], // Initialize with one empty field
      email_attachment_ids: null,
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
      // Step 1: Validate individual email fields
      const toEmails = formData.to_email || [];

      // Validate to_email array
      if (!toEmails || toEmails.length === 0) {
        allErrors.to_email = "At least one recipient email is required";
      } else {
        // Validate each email individually
        toEmails.forEach((email, index) => {
          if (!email || !email.trim()) {
            if (index === 0) {
              allErrors[`to_email_${index}`] = "Email is required";
            }
          } else {
            // Validate email format
            const emailError = validateEmail(email, false);
            if (emailError) {
              allErrors[`to_email_${index}`] = emailError;
            }
          }
        });

        // Check if at least one valid email exists
        const validEmails = toEmails.filter((email) => {
          if (!email || !email.trim()) return false;
          return EMAIL_REGEX.test(email.trim());
        });

        if (validEmails.length === 0 && !allErrors.to_email) {
          allErrors.to_email = "At least one valid recipient email is required";
        }
      }

      // Validate CC emails
      const ccEmails = formData.cc_email || [];
      ccEmails.forEach((email, index) => {
        if (email && email.trim()) {
          const emailError = validateEmail(email, false);
          if (emailError) {
            allErrors[`cc_email_${index}`] = emailError;
          }
        }
      });

      // Validate BCC emails
      const bccEmails = formData.bcc_email || [];
      bccEmails.forEach((email, index) => {
        if (email && email.trim()) {
          const emailError = validateEmail(email, false);
          if (emailError) {
            allErrors[`bcc_email_${index}`] = emailError;
          }
        }
      });

      // Step 2: Validate rest of the form with Yup (even if there are email errors)
      try {
        await validationSchema.validate(formData, { abortEarly: false });
      } catch (yupError) {
        if (yupError.name === "ValidationError") {
          // Merge Yup errors with email errors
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

      // Prepare payload matching API structure - filter out empty email strings
      const payload = {
        subject: formData.subject,
        slug: formData.slug,
        industries: formData.industries,
        structure: formData.structure,
        is_default: formData.is_default,
        bcc_email: (formData.bcc_email || []).filter(
          (email) => email && email.trim()
        ),
        cc_email: (formData.cc_email || []).filter(
          (email) => email && email.trim()
        ),
        notification_allow: formData.notification_allow,
        from_email: formData.from_email,
        to_email: (formData.to_email || []).filter(
          (email) => email && email.trim()
        ),
        email_attachment_ids: formData.email_attachment_ids,
      };

      if (mode === "add") {
        // Create email template
        const response = await api.post(
          "job_helpers/email_template/add",
          payload
        );

        if (response.status === 200 || response.status === 201) {
          toast.success(
            response?.data?.message || "Email template created successfully"
          );
          setLoading(false);
          onSuccess();
          handleClose();
        } else {
          toast.error(
            response?.data?.message || "Failed to create email template"
          );
          setLoading(false);
          // Don't close modal on error
        }
      } else {
        // Update email template
        const recordId = emailTemplateRecord?._id || emailTemplateRecord?.id;

        if (!recordId) {
          toast.error("Email template ID is missing. Cannot update.");
          setLoading(false);
          return;
        }

        const response = await api.put(
          `job_helpers/email_template/update/${recordId}`,
          payload
        );

        if (response.status === 200 || response.status === 201) {
          toast.success(
            response?.data?.message || "Email template updated successfully"
          );
          setLoading(false);
          onSuccess();
          handleClose();
        } else {
          toast.error(
            response?.data?.message || "Failed to update email template"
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
            `Failed to ${mode === "add" ? "create" : "update"} email template`;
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
        mode === "update" ? "Update Email Template" : "Create Email Template"
      }
      className="max-w-6xl"
      title={
        mode === "update" ? (
          <span className="flex items-center gap-2">
            <Edit className="w-5 h-5 flex-shrink-0" />
            <span className="truncate">Update Email Template</span>
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Plus className="w-5 h-5 flex-shrink-0" />
            <span className="truncate">Create New Email Template</span>
          </span>
        )
      }
    >
      {errors?.general && (
        <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
          {errors.general}
        </div>
      )}

      {mode === "update" &&
        (formData.subject || emailTemplateRecord?.subject) && (
          <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
            Editing: {formData.subject || emailTemplateRecord?.subject}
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
                name="subject"
                label="Email Subject"
                required
                errors={errors}
                value={formData.subject || ""}
                onChange={handleChange("subject")}
                placeholder="Enter email subject"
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
                placeholder="e.g., welcome_email"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Lowercase letters, numbers, and underscores only
              </p>
            </div>

            <div>
              <FormTextInput
                name="from_email"
                label="From Email"
                required
                errors={errors}
                value={formData.from_email || ""}
                onChange={handleChange("from_email")}
                placeholder="no-reply@example.com"
              />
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

            <div>
              <label className="flex items-center gap-2 mb-1">
                <input
                  type="checkbox"
                  checked={formData.notification_allow}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      notification_allow: e.target.checked,
                    })
                  }
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Allow Notifications
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Email Structure */}
        <div>
          <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white mb-3 sm:mb-4">
            Email Structure
          </h4>
          <div>
            <FormTextArea
              name="structure"
              label="Email Structure (HTML)"
              required
              errors={errors}
              value={formData.structure || ""}
              onChange={handleChange("structure")}
              placeholder="Enter HTML structure. Use variables like {{name}}, {{email}}, etc."
              rows={10}
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Use variables like {"{{name}}"}, {"{{email}}"}, {"{{date}}"} for
              dynamic content
            </p>
          </div>
        </div>

        {/* To Email */}
        <div className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-4 mb-3 sm:mb-4">
            <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white">
              To Email
            </h4>
            <button
              type="button"
              onClick={() => {
                setFormData({
                  ...formData,
                  to_email: [...(formData.to_email || []), ""],
                });
              }}
              className="self-start sm:self-auto text-primary hover:text-primary/80 text-sm flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors duration-200 border border-primary/20"
            >
              <Plus className="w-4 h-4" /> Add Email
            </button>
          </div>

          {!formData.to_email || formData.to_email.length === 0 ? (
            <div className="p-4 sm:p-6 bg-gray-50 dark:bg-gray-800/50 rounded-lg text-center">
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                No email addresses configured.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {formData.to_email.map((email, index) => (
                <div
                  key={index}
                  className="flex flex-col sm:flex-row gap-0 p-1 bg-gray-50 dark:bg-gray-800/50 rounded-lg"
                >
                  <div className="flex-1">
                    <FormTextInput
                      name={`to_email_${index}`}
                      label={`Email #${index + 1}`}
                      required={index === 0}
                      errors={errors}
                      value={email || ""}
                      onChange={(e) => {
                        const updatedEmails = [...formData.to_email];
                        updatedEmails[index] = e.target.value;
                        setFormData({ ...formData, to_email: updatedEmails });
                        // Clear individual field error
                        if (errors[`to_email_${index}`]) {
                          const newErrors = { ...errors };
                          delete newErrors[`to_email_${index}`];
                          setErrors(newErrors);
                        }
                        // Clear general to_email error if all emails are valid
                        if (errors.to_email && e.target.value.includes("@")) {
                          setErrors({ ...errors, to_email: undefined });
                        }
                      }}
                      placeholder="e.g., user@example.com"
                    />
                  </div>
                  {formData.to_email.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const updatedEmails = formData.to_email.filter(
                          (_, i) => i !== index
                        );
                        setFormData({ ...formData, to_email: updatedEmails });
                        // Clear error for removed field
                        if (errors[`to_email_${index}`]) {
                          const newErrors = { ...errors };
                          delete newErrors[`to_email_${index}`];
                          setErrors(newErrors);
                        }
                      }}
                      className="self-end sm:self-center p-2 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-all duration-200 flex items-center justify-center mt-6"
                      title="Remove email"
                    >
                      <Trash className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {errors.to_email && typeof errors.to_email === "string" && (
            <p className="mt-1 text-sm text-red-600">{errors.to_email}</p>
          )}
        </div>

        {/* CC Email */}
        <div className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-4 mb-3 sm:mb-4">
            <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white">
              CC Email
            </h4>
            <button
              type="button"
              onClick={() => {
                setFormData({
                  ...formData,
                  cc_email: [...(formData.cc_email || []), ""],
                });
              }}
              className="self-start sm:self-auto text-primary hover:text-primary/80 text-sm flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors duration-200 border border-primary/20"
            >
              <Plus className="w-4 h-4" /> Add Email
            </button>
          </div>

          {!formData.cc_email || formData.cc_email.length === 0 ? (
            <div className="p-4 sm:p-6 bg-gray-50 dark:bg-gray-800/50 rounded-lg text-center">
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                No CC emails configured.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {formData.cc_email.map((email, index) => (
                <div
                  key={index}
                  className="flex flex-col sm:flex-row gap-0 p-1 bg-gray-50 dark:bg-gray-800/50 rounded-lg"
                >
                  <div className="flex-1">
                    <FormTextInput
                      name={`cc_email_${index}`}
                      label={`Email #${index + 1}`}
                      errors={errors}
                      value={email || ""}
                      onChange={(e) => {
                        const updatedEmails = [...formData.cc_email];
                        updatedEmails[index] = e.target.value;
                        setFormData({ ...formData, cc_email: updatedEmails });
                        // Clear individual field error
                        if (errors[`cc_email_${index}`]) {
                          const newErrors = { ...errors };
                          delete newErrors[`cc_email_${index}`];
                          setErrors(newErrors);
                        }
                      }}
                      placeholder="e.g., cc@example.com"
                    />
                  </div>
                  {formData.cc_email.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const updatedEmails = formData.cc_email.filter(
                          (_, i) => i !== index
                        );
                        setFormData({ ...formData, cc_email: updatedEmails });
                        // Clear error for removed field
                        if (errors[`cc_email_${index}`]) {
                          const newErrors = { ...errors };
                          delete newErrors[`cc_email_${index}`];
                          setErrors(newErrors);
                        }
                      }}
                      className="self-end sm:self-center p-2 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-all duration-200 flex items-center justify-center mt-6"
                      title="Remove email"
                    >
                      <Trash className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* BCC Email */}
        <div className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-4 mb-3 sm:mb-4">
            <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white">
              BCC Email
            </h4>
            <button
              type="button"
              onClick={() => {
                setFormData({
                  ...formData,
                  bcc_email: [...(formData.bcc_email || []), ""],
                });
              }}
              className="self-start sm:self-auto text-primary hover:text-primary/80 text-sm flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors duration-200 border border-primary/20"
            >
              <Plus className="w-4 h-4" /> Add Email
            </button>
          </div>

          {!formData.bcc_email || formData.bcc_email.length === 0 ? (
            <div className="p-4 sm:p-6 bg-gray-50 dark:bg-gray-800/50 rounded-lg text-center">
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                No BCC emails configured.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {formData.bcc_email.map((email, index) => (
                <div
                  key={index}
                  className="flex flex-col sm:flex-row gap-0 p-1 bg-gray-50 dark:bg-gray-800/50 rounded-lg"
                >
                  <div className="flex-1">
                    <FormTextInput
                      name={`bcc_email_${index}`}
                      label={`Email #${index + 1}`}
                      errors={errors}
                      value={email || ""}
                      onChange={(e) => {
                        const updatedEmails = [...formData.bcc_email];
                        updatedEmails[index] = e.target.value;
                        setFormData({ ...formData, bcc_email: updatedEmails });
                        // Clear individual field error
                        if (errors[`bcc_email_${index}`]) {
                          const newErrors = { ...errors };
                          delete newErrors[`bcc_email_${index}`];
                          setErrors(newErrors);
                        }
                      }}
                      placeholder="e.g., bcc@example.com"
                    />
                  </div>
                  {formData.bcc_email.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const updatedEmails = formData.bcc_email.filter(
                          (_, i) => i !== index
                        );
                        setFormData({ ...formData, bcc_email: updatedEmails });
                        // Clear error for removed field
                        if (errors[`bcc_email_${index}`]) {
                          const newErrors = { ...errors };
                          delete newErrors[`bcc_email_${index}`];
                          setErrors(newErrors);
                        }
                      }}
                      className="self-end sm:self-center p-2 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-all duration-200 flex items-center justify-center mt-6"
                      title="Remove email"
                    >
                      <Trash className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
