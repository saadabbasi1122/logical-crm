import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import FormSelectInput from "../../components/ui/FormSelectInput";
import FormCheckbox from "../../components/ui/FormCheckbox";
import { Edit, Plus } from "lucide-react";
import * as Yup from "yup";
import api from "../../lib/api";

export default function AddUpdateJobStatusModal({
  isOpen,
  onClose,
  onSuccess,
  jobStatus,
  mode = "add", // "add" or "update"
  systemJobStaDrd = [],
}) {
  const [formData, setFormData] = useState({
    name: "",
    priority: "",
    profitCalculationFlag: false,
    systemJobStatusId: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validationSchema = Yup.object({
    name: Yup.string().required("Name is required"),
    priority: Yup.string().required("Priority is required"),
    systemJobStatusId: Yup.string().required("System Job Status is required"),
  });

  useEffect(() => {
    if (mode === "update" && jobStatus && isOpen) {
      setFormData({
        name: jobStatus.name || "",
        priority: jobStatus.priority || "",
        profitCalculationFlag: jobStatus.profitCalculationFlag || false,
        systemJobStatusId:
          jobStatus?.systemJobStatusId?._id ||
          jobStatus?.systemJobStatusId ||
          "",
      });
    } else if (mode === "add" && isOpen) {
      resetForm();
    }
  }, [jobStatus, isOpen, mode]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleCheckboxChange = (field) => (e) => {
    const value = e.target.checked;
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await validationSchema.validate(formData, { abortEarly: false });
      setErrors({});

      const payload = {
        name: formData.name,
        priority: Number(formData.priority),
        profitCalculationFlag: !!formData.profitCalculationFlag,
        systemJobStatusId: formData.systemJobStatusId,
      };

      let response;
      if (mode === "add") {
        response = await api.post("job_helpers/job_status/create", payload);
      } else {
        response = await api.put(
          `job_helpers/job_status/update/${jobStatus?._id}`,
          payload
        );
      }

      if (response?.status === 200 || response?.status === 201) {
        const successMessage =
          mode === "add"
            ? "Job status created successfully"
            : "Job status updated successfully";
        toast.success(successMessage);
        onSuccess();
        onClose();
        resetForm();
      } else {
        const errorMessage =
          mode === "add"
            ? "Failed to add job status"
            : "Failed to update job status";
        toast.error(errorMessage);
      }
    } catch (error) {
      if (error.name === "ValidationError" || error.inner) {
        // Handle Yup validation errors
        const newErrors = {};
        error.inner.forEach((err) => {
          newErrors[err.path] = err.message;
        });
        setErrors(newErrors);
      } else {
        // Handle API errors
        const apiErrors = error.response?.data;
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
            (mode === "add"
              ? "Failed to add job status"
              : "Failed to update job status");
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
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      priority: "",
      profitCalculationFlag: false,
      systemJobStatusId: "",
    });
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const submitButtonText =
    mode === "add" ? "Create Job Status" : "Update Job Status";

  return (
    <Modal
      open={!isOpen}
      cancelButtonRef={null}
      handleModal={handleClose}
      handleModalSubmit={handleSubmit}
      isLoading={loading}
      modalType={mode === "add" ? "create" : "edit"}
      saveButtonText={submitButtonText}
      className="max-w-lg"
      title={
        mode === "add" ? (
          <span className="flex items-center gap-2">
            <Plus className="w-5 h-5" /> Create Job Status
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Edit className="w-5 h-5" /> Update Job Status
          </span>
        )
      }
    >
      {errors.general && (
        <div className=" mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
          {errors.general}
        </div>
      )}

      {mode === "update" && jobStatus?.name && (
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
          Editing: {jobStatus.name}
        </p>
      )}

      <div className="grid grid-cols-1 gap-8">
        <div className="space-y-4">
          <div>
            <FormTextInput
              name="name"
              label="Name"
              required
              errors={errors}
              value={formData.name || ""}
              onChange={handleChange("name")}
              placeholder="Enter name"
            />
          </div>

          <div>
            <FormTextInput
              name="priority"
              label="Priority"
              required
              errors={errors}
              value={formData.priority || ""}
              onChange={handleChange("priority")}
              placeholder="Enter Priority"
            />
          </div>

          <div>
            <FormSelectInput
              name="systemJobStatusId"
              label="System Job Status"
              required
              options={systemJobStaDrd}
              valueProp="_id"
              labelProp="name"
              value={formData.systemJobStatusId}
              onChange={handleSelectChange("systemJobStatusId")}
              errors={errors}
              defaultOption="Select System Job Status"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <FormCheckbox
              name="profitCalculationFlag"
              labelText="Profit Calculation Flag"
              checked={formData.profitCalculationFlag || false}
              onChange={handleCheckboxChange("profitCalculationFlag")}
              errors={errors}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
