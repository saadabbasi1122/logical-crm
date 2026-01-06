import React, { useState, useEffect, useRef } from "react";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import FormTextArea from "../../components/ui/FormTextArea";
import { Edit, Plus } from "lucide-react";
import * as Yup from "yup";

const userSchema = () => {
  return Yup.object().shape({
    key: Yup.string().required("Key is required"),
    isJson: Yup.boolean().required("JSON flag is required"),
    encrypted: Yup.boolean().required("Encrypted flag is required"),

    value: Yup.lazy((val, context) => {
      const isJson = context?.parent?.isJson;

      if (isJson) {
        return Yup.string()
          .required("Value is required")
          .test("is-json", "Must be valid JSON", (value) => {
            if (!value) return false;
            try {
              JSON.parse(value);
              return true;
            } catch {
              return false;
            }
          });
      } else {
        return Yup.string()
          .required("Value is required")
          .test(
            "not-json",
            "JSON values are not allowed when JSON toggle is off. Please enter a simple text value or enable the JSON toggle.",
            (value) => {
              if (!value) return true;
              const trimmed = value.trim();
              if (
                (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
                (trimmed.startsWith("[") && trimmed.endsWith("]"))
              ) {
                try {
                  JSON.parse(trimmed);
                  return false;
                } catch {
                  return true;
                }
              }
              return true;
            }
          );
      }
    }),
  });
};

export default function AddUpdateSettingModal({
  isOpen,
  onClose,
  onSuccess,
  settingRecord,
  mode = "add",
  isLoading,
}) {
  const [formData, setFormData] = useState({
    key: "",
    encrypted: false,
    isJson: false,
    value: "",
  });
  const [errors, setErrors] = useState({});
  const cancelButtonRef = useRef(null);

  useEffect(() => {
    if (mode === "update" && settingRecord && isOpen) {
      setFormData({
        key: settingRecord?.key || "",
        isJson: settingRecord?.isJson || false,
        encrypted: settingRecord?.encrypted || false,
        value:
          settingRecord?.isJson && typeof settingRecord.value === "object"
            ? JSON.stringify(settingRecord.value, null, 2)
            : typeof settingRecord.value === "object"
            ? JSON.stringify(settingRecord.value, null, 2)
            : settingRecord.value || "",
      });
      setErrors({});
    } else if (mode === "add" && isOpen) {
      resetForm();
    }
  }, [settingRecord, isOpen, mode]);

  // Handle isJson toggle
  const handleIsJsonChange = (e) => {
    const isJson = e.target.checked;
    setFormData((prev) => {
      let newValue = prev.value || "";

      if (isJson) {
        if (typeof prev.value !== "string") {
          if (typeof prev.value === "object") {
            newValue = JSON.stringify(prev.value, null, 2);
          } else {
            newValue = "{}";
          }
        }
      } else {
        if (typeof prev.value === "string") {
          try {
            const parsed = JSON.parse(prev.value);
            if (typeof parsed === "object" && !Array.isArray(parsed)) {
              const keys = Object.keys(parsed);
              if (keys.length === 1) {
                newValue = String(parsed[keys[0]]);
              } else {
                newValue = "";
              }
            } else {
              newValue = String(parsed);
            }
          } catch {
            newValue = prev.value;
          }
        } else if (typeof prev.value === "object") {
          newValue = JSON.stringify(prev.value);
        }
      }

      return {
        ...prev,
        isJson,
        value: newValue,
      };
    });
  };

  const resetForm = () => {
    setFormData({
      key: "",
      encrypted: false,
      isJson: false,
      value: "",
    });
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    try {
      await userSchema().validate(formData, { abortEarly: false });

      const submitData = { ...formData };
      if (formData.isJson && typeof formData.value === "string") {
        try {
          submitData.value = JSON.parse(formData.value);
        } catch (parseError) {
          setErrors({ value: "Invalid JSON format" });
          return;
        }
      }

      onSuccess(submitData);
    } catch (err) {
      if (err.name === "ValidationError") {
        const yupErrors = {};
        if (err.inner) {
          err.inner.forEach((error) => {
            yupErrors[error.path] = error.message;
          });
        } else if (err.errors) {
          err.errors.forEach((error) => {
            if (error.path) {
              yupErrors[error.path] = error.message;
            }
          });
        }
        setErrors(yupErrors);
      } else {
        const errorMessage =
          err.response?.data?.message ||
          (mode === "add"
            ? "Failed to create setting"
            : "Failed to update setting");
        setErrors({ general: errorMessage });
      }
    }
  };

  const modalTitle = (
    <span className="flex items-center gap-2">
      {mode === "add" ? (
        <>
          <Plus className="w-5 h-5" /> Create New Setting
        </>
      ) : (
        <>
          <Edit className="w-5 h-5" /> Edit Setting
        </>
      )}
    </span>
  );

  const submitButtonText = isLoading
    ? mode === "add"
      ? "Creating..."
      : "Updating..."
    : mode === "add"
    ? "Create Setting"
    : "Update Setting";

  if (!isOpen) return null;

  return (
    <Modal
      open={false}
      cancelButtonRef={cancelButtonRef}
      handleModal={handleClose}
      handleModalSubmit={handleSubmit}
      isLoading={isLoading}
      modalType={mode === "update" ? "edit" : "create"}
      saveButtonText={submitButtonText}
      className="max-w-4xl"
      title={modalTitle}
    >
      {errors.general && (
        <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
          {errors.general}
        </div>
      )}

      {mode === "update" && settingRecord?.key && (
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
          Editing: {settingRecord.key}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-3 space-y-6">
          <div>
            <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
              Setting Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormTextInput
                name="key"
                label="Key"
                required
                errors={errors}
                value={formData.key || ""}
                onChange={(e) =>
                  setFormData({ ...formData, key: e.target.value })
                }
                placeholder="Enter setting key"
                disabled={mode === "update"}
              />

              <div className="flex items-center gap-4 mt-6">
                <label className="flex items-center cursor-pointer">
                  <div className="relative">
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={formData.isJson || false}
                      onChange={handleIsJsonChange}
                    />
                    <div
                      className={`block w-14 h-8 rounded-full ${
                        formData.isJson ? "bg-primary" : "bg-gray-300"
                      }`}
                    ></div>
                    <div
                      className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition ${
                        formData.isJson ? "transform translate-x-6" : ""
                      }`}
                    ></div>
                  </div>
                  <div className="ml-3 text-gray-700 font-medium">Is JSON</div>
                </label>

                <label className="flex items-center cursor-pointer">
                  <div className="relative">
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={formData.encrypted || false}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          encrypted: e.target.checked,
                        })
                      }
                    />
                    <div
                      className={`block w-14 h-8 rounded-full ${
                        formData.encrypted ? "bg-primary" : "bg-gray-300"
                      }`}
                    ></div>
                    <div
                      className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition ${
                        formData.encrypted ? "transform translate-x-6" : ""
                      }`}
                    ></div>
                  </div>
                  <div className="ml-3 text-gray-700 font-medium">
                    Encrypted
                  </div>
                </label>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
                {formData.isJson ? "Value (JSON)" : "Value"}
              </h4>

              <div className="mt-2 w-full">
                {formData.isJson ? (
                  <FormTextArea
                    name="value"
                    label="JSON Value"
                    required
                    rows={8}
                    errors={errors}
                    value={formData.value || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, value: e.target.value })
                    }
                    placeholder='Enter JSON (e.g., {"key": "value"})'
                  />
                ) : (
                  <FormTextArea
                    name="value"
                    label="Value"
                    required
                    rows={4}
                    errors={errors}
                    value={formData.value || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, value: e.target.value })
                    }
                    placeholder="Enter setting value"
                  />
                )}
                {formData.isJson && (
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    Enter valid JSON format. The JSON will be parsed and stored
                    as an object.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
