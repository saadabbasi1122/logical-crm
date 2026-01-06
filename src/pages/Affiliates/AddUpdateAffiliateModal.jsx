import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import FormSelectInput from "../../components/ui/FormSelectInput";
import * as Yup from "yup";
import { validateEmail } from "../../utils/emailValidation";

export default function AddUpdateAffiliateModal({
  isOpen,
  onClose,
  onSuccess,
  affiliate,
  mode = "add", // "add" or "update"
}) {
  const [formData, setFormData] = useState({
    fullName: "",
    companyName: "",
    email: "",
    active: "Yes",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validationSchema = Yup.object({
    fullName: Yup.string().required("Full Name is required"),
    companyName: Yup.string().required("Company Name is required"),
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
    active: Yup.string().required("Active status is required"),
  });

  useEffect(() => {
    if (mode === "update" && affiliate && isOpen) {
      setFormData({
        fullName: affiliate.fullName || "",
        companyName: affiliate.companyName || "",
        email: affiliate.email || "",
        active: affiliate.active || "Yes",
      });
    } else if (mode === "add" && isOpen) {
      resetForm();
    }
  }, [affiliate, isOpen, mode]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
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

      // Mock API call - replace with actual API
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const successMessage =
        mode === "add"
          ? "Affiliate campaign created successfully"
          : "Affiliate campaign updated successfully";

      toast.success(successMessage);
      onSuccess();
      onClose();
      resetForm();
    } catch (error) {
      if (error.inner) {
        const newErrors = {};
        error.inner.forEach((err) => {
          newErrors[err.path] = err.message;
        });
        setErrors(newErrors);
      } else {
        const errorMessage =
          mode === "add"
            ? "Failed to add affiliate campaign"
            : "Failed to update affiliate campaign";
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      fullName: "",
      companyName: "",
      email: "",
      active: "Yes",
    });
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const modalTitle = (
    <div className="absolute left-1/2 transform -translate-x-1/2 text-center">
      {mode === "add"
        ? "Add Affiliate Campaigns"
        : "Update Affiliate Campaigns"}
    </div>
  );
  const submitButtonText = loading
    ? mode === "add"
      ? "Adding..."
      : "Updating..."
    : "Submit";

  return (
    <>
      <style>
        {`
          .modal-footer-center .flex {
            justify-content: center !important;
          }
        `}
      </style>
      <Modal
        open={!isOpen}
        handleModal={handleClose}
        title={modalTitle}
        modalType="save"
        handleModalSubmit={handleSubmit}
        saveButtonText={submitButtonText}
        isLoading={loading}
        className="max-w-lg mx-auto modal-footer-center"
        style={{
          maxWidth: "600px",
          width: "95%",
          margin: "0 auto",
        }}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormTextInput
              label="Full Name"
              value={formData.fullName}
              onChange={handleChange("fullName")}
              error={errors.fullName}
              placeholder="Enter full name"
              required
            />
            <FormTextInput
              label="Company Name"
              value={formData.companyName}
              onChange={handleChange("companyName")}
              error={errors.companyName}
              placeholder="Enter company name"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormTextInput
              label="Email"
              type="email"
              value={formData.email}
              onChange={handleChange("email")}
              error={errors.email}
              placeholder="example@gmail.com"
              required
            />
            <FormSelectInput
              label="Active"
              value={formData.active}
              onChange={handleChange("active")}
              error={errors.active}
              options={[
                { value: "Yes", label: "Yes" },
                { value: "No", label: "No" },
              ]}
              required
            />
          </div>
        </div>
      </Modal>
    </>
  );
}
