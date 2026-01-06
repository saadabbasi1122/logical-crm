import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import JsonFormatter from "../../components/ui/JsonFormatter";
import * as Yup from "yup";
import {
  createThirdParty,
  updateThirdParty,
  getThirdPartyById,
} from "../../services/thirdPartyService";

export default function AddUpdateThirdPartyModal({
  isOpen,
  onClose,
  onSuccess,
  thirdParty,
  mode = "add", // "add" or "update"
}) {
  const [formData, setFormData] = useState({
    name: "",
    url: "",
    headers: JSON.stringify(
      {
        Authorization: "Bearer <API_TOKEN>",
        "Content-Type": "application/json",
      },
      null,
      2
    ),
    body: JSON.stringify(
      {
        message: "hello from logicalCRM",
      },
      null,
      2
    ),
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(false);

  const validationSchema = Yup.object({
    name: Yup.string().required("Name is required"),
    url: Yup.string().url("Invalid URL format").required("URL is required"),
    headers: Yup.string()
      .required("Headers are required")
      .test("is-valid-json", "Headers must be valid JSON", (value) => {
        if (!value) return false;
        try {
          const parsed = JSON.parse(value);
          return typeof parsed === "object" && parsed !== null;
        } catch {
          return false;
        }
      }),
    body: Yup.string()
      .required("Body is required")
      .test("is-valid-json", "Body must be valid JSON", (value) => {
        if (!value) return false;
        try {
          const parsed = JSON.parse(value);
          return typeof parsed === "object" && parsed !== null;
        } catch {
          return false;
        }
      }),
  });

  const fetchThirdPartyById = async () => {
    if (!thirdParty?._id) {
      toast.error("Third party ID not found");
      return;
    }

    setFetchingData(true);
    try {
      const response = await getThirdPartyById(thirdParty._id);
      if (response.status === 200 || response.status === 201) {
        const data = response?.data?.data || response?.data;
        setFormData({
          name: data.name || "",
          url: data.url || "",
          headers: JSON.stringify(data.headers || {}, null, 2),
          body: JSON.stringify(data.body || {}, null, 2),
        });
      }
    } catch (error) {
      console.error("Error fetching third party by ID:", error);
      toast.error(
        error?.response?.data?.message || "Failed to fetch third party details"
      );
      // Fallback to using the prop data if API call fails
      setFormData({
        name: thirdParty.name || "",
        url: thirdParty.url || "",
        headers: JSON.stringify(thirdParty.headers || {}, null, 2),
        body: JSON.stringify(thirdParty.body || {}, null, 2),
      });
    } finally {
      setFetchingData(false);
    }
  };

  useEffect(() => {
    if (mode === "update" && thirdParty && isOpen) {
      fetchThirdPartyById();
    } else if (mode === "add" && isOpen) {
      resetForm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thirdParty?._id, isOpen, mode]);

  const handleChange = (field) => (e) => {
    const value = e.target ? e.target.value : e; // Handle both event and direct value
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

      // Parse JSON strings to objects
      let headers, body;
      try {
        headers = JSON.parse(formData.headers);
      } catch (error) {
        toast.error("Invalid JSON in headers field");
        setErrors((prev) => ({ ...prev, headers: "Invalid JSON format" }));
        setLoading(false);
        return;
      }

      try {
        body = JSON.parse(formData.body);
      } catch (error) {
        toast.error("Invalid JSON in body field");
        setErrors((prev) => ({ ...prev, body: "Invalid JSON format" }));
        setLoading(false);
        return;
      }

      // Prepare API payload
      const payload = {
        name: formData.name,
        url: formData.url,
        headers: headers,
        body: body,
      };

      // Call real API
      let response;
      if (mode === "add") {
        response = await createThirdParty(payload);
        toast.success(
          response?.data?.message ||
            "Third party integration created successfully"
        );
      } else {
        response = await updateThirdParty(thirdParty._id, payload);
        toast.success(
          response?.data?.message ||
            "Third party integration updated successfully"
        );
      }

      onSuccess();
      onClose();
      resetForm();
    } catch (error) {
      console.error("Error submitting form:", error);

      if (error.inner) {
        // Yup validation errors
        const newErrors = {};
        error.inner.forEach((err) => {
          newErrors[err.path] = err.message;
        });
        setErrors(newErrors);
        // Show first error as toast
        if (error.inner.length > 0) {
          toast.error(error.inner[0].message);
        }
      } else {
        // API errors
        const errorMessage =
          error?.response?.data?.message ||
          error?.response?.data?.error ||
          (mode === "add"
            ? "Failed to add third party integration"
            : "Failed to update third party integration");
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      url: "",
      headers: JSON.stringify(
        {
          Authorization: "Bearer <API_TOKEN>",
          "Content-Type": "application/json",
        },
        null,
        2
      ),
      body: JSON.stringify(
        {
          message: "hello from logicalCRM",
        },
        null,
        2
      ),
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
        ? "Add Third Party Integration"
        : "Update Third Party Integration"}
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
        isLoading={loading || fetchingData}
        className="max-w-2xl mx-auto modal-footer-center"
        style={{
          maxWidth: "700px",
          width: "95%",
          margin: "0 auto",
        }}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <FormTextInput
              label="Name"
              name="name"
              value={formData.name}
              onChange={handleChange("name")}
              errors={errors}
              placeholder="Enter third party name (e.g., ReplySystemw)"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4">
            <FormTextInput
              label="URL"
              name="url"
              type="url"
              value={formData.url}
              onChange={handleChange("url")}
              errors={errors}
              placeholder="Enter URL (e.g., https://reply.example.com)"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4">
            <JsonFormatter
              label="Headers"
              name="headers"
              value={formData.headers}
              onChange={handleChange("headers")}
              errors={errors}
              placeholder='Enter JSON value, e.g., {"Authorization": "Bearer <API_TOKEN>", "Content-Type": "application/json"}'
              required
              rows={6}
            />
          </div>

          <div className="grid grid-cols-1 gap-4">
            <JsonFormatter
              label="Body"
              name="body"
              value={formData.body}
              onChange={handleChange("body")}
              errors={errors}
              placeholder='Enter JSON value, e.g., {"message": "hello from logicalCRM"}'
              required
              rows={6}
            />
          </div>
        </div>
      </Modal>
    </>
  );
}
