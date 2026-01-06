import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import api from "../../lib/api";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import FormTextArea from "../../components/ui/FormTextArea";
import FormSelectInput from "../../components/ui/FormSelectInput";
import PhoneInput from "../../components/ui/PhoneInput";
import { Edit, Plus } from "lucide-react";
import * as Yup from "yup";
import { validateEmail } from "../../utils/emailValidation";

export default function AddUpdateWebFormModal({
  isOpen,
  onClose,
  onSuccess,
  webFormRecord,
  mode = "add", // "add" or "update"
}) {
  const [formData, setFormData] = useState({
    contact_name: "",
    email: "",
    phone: "",
    location: "",
    industry: "",
    message: "",
    created_by: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [industries, setIndustries] = useState([]);
  const [loadingIndustries, setLoadingIndustries] = useState(false);

  // Helper function to validate phone number
  const validatePhoneNumber = (phone) => {
    if (!phone) return true; // Phone is optional
    return phone.trim().length > 0;
  };

  const validationSchema = Yup.object({
    contact_name: Yup.string().required("Contact Name is required"),
    email: Yup.string()
      .required("Email is required")
      .test(
        "valid-email",
        "Invalid email format. Must include a valid domain (e.g., example@gmail.com, info@company.com)",
        function (value) {
          if (!value) return true; // required check is handled above
          const error = validateEmail(value, false);
          return error === null; // Return true if valid (no error)
        }
      ),
    phone: Yup.string()
      .required("Phone is required")
      .test(
        "max-digits",
        "Phone number must be less than 20 digits",
        function (value) {
          if (!value) return true; // required check is handled above
          // Count only digits in the phone number (removing +, spaces, dashes, etc.)
          const digitCount = (value.match(/\d/g) || []).length;
          return digitCount < 20;
        }
      ),
    location: Yup.string().required("Location is required"),
    industry: Yup.string().required("Industry is required"),
    message: Yup.string().required("Message is required"),
    created_by: Yup.string().required("Created By is required"),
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
      const response = await api.post("industry/getAll");
      if (response.status === 200 && response.data?.success) {
        const industriesList = response.data?.data?.industries || [];
        setIndustries(industriesList);
      } else {
        toast.error("Failed to fetch industries");
      }
    } catch (error) {
      const errorMessage =
        error?.response?.data?.message ||
        "Failed to fetch industries. Please try again.";
      toast.error(errorMessage);
    } finally {
      setLoadingIndustries(false);
    }
  };

  useEffect(() => {
    if (mode === "update" && webFormRecord && isOpen) {
      // Use webFormRecord data directly (already fetched in parent)
      setFormData({
        contact_name: webFormRecord.contact_name || "",
        email: webFormRecord.email || "",
        phone: webFormRecord.phone || "",
        location: webFormRecord.location || "",
        industry: webFormRecord.industry?._id || webFormRecord.industry || "",
        message: webFormRecord.message || "",
        created_by: webFormRecord.created_by || "",
      });
    } else if (mode === "add" && isOpen) {
      resetForm();
    }
  }, [webFormRecord, isOpen, mode]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSelectChange = (field) => (value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handlePhoneChange = (value) => {
    setFormData((prev) => ({ ...prev, phone: value || "" }));
    if (errors.phone) {
      setErrors((prev) => ({ ...prev, phone: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await validationSchema.validate(formData, { abortEarly: false });
      setErrors({});

      // Prepare payload matching API structure
      const payload = {
        contact_name: formData.contact_name,
        email: formData.email,
        phone: formData.phone,
        location: formData.location,
        industry: formData.industry,
        created_by: formData.created_by,
        message: formData.message,
      };

      if (mode === "add") {
        // Create webform
        const response = await api.post("webform/create", payload);

        if (response.status === 200 || response.status === 201) {
          toast.success(
            response?.data?.message || "Webform created successfully"
          );
          onSuccess();
          handleClose();
        } else {
          toast.error("Failed to create web form record");
        }
      } else {
        // Update webform
        const recordId = webFormRecord?._id || webFormRecord?.id;

        if (!recordId) {
          toast.error("Web form ID is missing. Cannot update.");
          return;
        }

        const response = await api.put(`webform/update/${recordId}`, payload);

        if (response.status === 200 || response.status === 201) {
          toast.success(
            response?.data?.message || "Webform updated successfully"
          );
          onSuccess();
          handleClose();
        } else {
          toast.error("Failed to update web form record");
        }
      }
    } catch (err) {
      if (err.name === "ValidationError") {
        const yupErrors = {};
        err.inner.forEach((error) => {
          yupErrors[error.path] = error.message;
        });
        setErrors(yupErrors);
      } else {
        // Handle API errors - similar to User form
        const apiErrors = err?.response?.data;
        const apiErrorObj = {};

        // Handle error response with status and errors array (like User form)
        if (apiErrors?.status === "error" && apiErrors.errors) {
          const errorMessages = Array.isArray(apiErrors.errors)
            ? apiErrors.errors.join(", ")
            : apiErrors.errors;

          // Show both message and error if both exist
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
        } else {
          // Handle other error formats
          let hasValidationErrors = false;
          let errorText = "";

          // Handle validation errors from API (error array format)
          if (err?.response?.data?.error) {
            const errorData = err.response.data.error;

            if (Array.isArray(errorData)) {
              // Format: [{ "phone": "Phone number must be at most 20 characters long." }]
              errorData.forEach((err) => {
                if (typeof err === "object") {
                  Object.keys(err).forEach((key) => {
                    const errorMsg = err[key];
                    apiErrorObj[key] = errorMsg;
                    errorText += (errorText ? ", " : "") + errorMsg;
                    hasValidationErrors = true;
                  });
                } else if (typeof err === "string") {
                  apiErrorObj.general = err;
                  errorText += (errorText ? ", " : "") + err;
                  hasValidationErrors = true;
                }
              });
            } else if (typeof errorData === "object") {
              // Format: { "email": "Please enter a valid email address" }
              Object.keys(errorData).forEach((key) => {
                const errorMsg = errorData[key];
                apiErrorObj[key] = errorMsg;
                errorText += (errorText ? ", " : "") + errorMsg;
                hasValidationErrors = true;
              });
            } else if (typeof errorData === "string") {
              apiErrorObj.general = errorData;
              errorText = errorData;
              hasValidationErrors = true;
            }
          }

          // Handle errors in errors field (alternative format)
          if (err?.response?.data?.errors) {
            const errorsData = err.response.data.errors;

            if (Array.isArray(errorsData)) {
              errorsData.forEach((err) => {
                if (typeof err === "string") {
                  apiErrorObj.general = err;
                  errorText += (errorText ? ", " : "") + err;
                  hasValidationErrors = true;
                } else if (typeof err === "object") {
                  Object.keys(err).forEach((key) => {
                    const errorMsg = err[key];
                    apiErrorObj[key] = errorMsg;
                    errorText += (errorText ? ", " : "") + errorMsg;
                    hasValidationErrors = true;
                  });
                }
              });
            } else if (typeof errorsData === "object") {
              Object.keys(errorsData).forEach((key) => {
                const errorMsg = errorsData[key];
                apiErrorObj[key] = errorMsg;
                errorText += (errorText ? ", " : "") + errorMsg;
                hasValidationErrors = true;
              });
            }
          }

          // Handle general error message from backend - show both message and error if both exist
          if (err?.response?.data?.message) {
            if (errorText) {
              // Both message and error exist - show both
              const combinedMessage = `${err.response.data.message}: ${errorText}`;
              apiErrorObj.general = combinedMessage;
              setErrors(apiErrorObj);
              toast.error(combinedMessage);
            } else {
              // Only message exists
              apiErrorObj.general = err.response.data.message;
              setErrors(apiErrorObj);
              toast.error(err.response.data.message);
            }
          } else if (errorText) {
            // Only error exists, no message
            if (!apiErrorObj.general) {
              apiErrorObj.general = errorText;
            }
            setErrors(apiErrorObj);
            toast.error(errorText);
          }

          // Set errors for display
          if (Object.keys(apiErrorObj).length > 0) {
            setErrors(apiErrorObj);
          } else {
            // Fallback to default error message
            const errorMessage = "An error occurred. Please try again.";
            setErrors({ general: errorMessage });
            toast.error(errorMessage);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      contact_name: "",
      email: "",
      phone: "",
      location: "",
      industry: "",
      message: "",
      created_by: "",
    });
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const modalTitle = (
    <span className="flex items-center gap-2">
      {mode === "add" ? (
        <>
          <Plus className="w-5 h-5" /> Add New Web Form Record
        </>
      ) : (
        <>
          <Edit className="w-5 h-5" /> Edit Web Form Record
        </>
      )}
    </span>
  );

  const submitButtonText = loading
    ? mode === "add"
      ? "Creating..."
      : "Updating..."
    : mode === "add"
    ? "Create Record"
    : "Update Record";

  if (!isOpen) return null;

  return (
    <Modal
      open={false}
      handleModal={handleClose}
      title={modalTitle}
      modalType={mode === "add" ? "create" : "edit"}
      handleModalSubmit={handleSubmit}
      saveButtonText={submitButtonText}
      isLoading={loading}
      className="max-w-4xl"
    >
      {errors.general && (
        <div className=" mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
          {errors.general}
        </div>
      )}

      {mode === "update" && webFormRecord?.contact_name && (
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
          Editing: {webFormRecord.contact_name}
        </p>
      )}

      <div className="space-y-6">
        {/* Basic Information */}
        <div>
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Basic Information
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormTextInput
              label="Contact Name"
              name="contact_name"
              value={formData.contact_name}
              onChange={handleChange("contact_name")}
              errors={errors}
              placeholder="Enter contact name"
              required
            />
            <FormTextInput
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange("email")}
              errors={errors}
              placeholder="example@gmail.com"
              required
            />
          </div>
        </div>

        {/* Contact Information */}
        <div>
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Contact Information
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <PhoneInput
              name="phone"
              label="Phone"
              required
              defaultIso="us"
              value={formData.phone}
              onChange={handlePhoneChange}
              error={errors.phone}
              placeholder="Enter phone number"
            />
            <FormTextInput
              label="Location"
              name="location"
              value={formData.location}
              onChange={handleChange("location")}
              errors={errors}
              placeholder="Enter location"
              required
            />
          </div>
        </div>

        {/* Additional Information */}
        <div>
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Additional Information
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormSelectInput
              name="industry"
              label="Industry"
              options={industries}
              valueProp="_id"
              labelProp="name"
              value={formData.industry}
              onChange={handleSelectChange("industry")}
              errors={errors}
              required="*"
              defaultOption="Select Industry"
              disabled={loadingIndustries}
            />
            <FormTextInput
              label="Created By"
              name="created_by"
              value={formData.created_by}
              onChange={handleChange("created_by")}
              errors={errors}
              placeholder="Enter creator"
              required
            />
          </div>
        </div>

        {/* Message */}
        <div>
          <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
            Message
          </h4>
          <FormTextArea
            label="Message"
            name="message"
            value={formData.message}
            onChange={handleChange("message")}
            errors={errors}
            placeholder="Enter message"
            rows={4}
            required
          />
        </div>
      </div>
    </Modal>
  );
}
