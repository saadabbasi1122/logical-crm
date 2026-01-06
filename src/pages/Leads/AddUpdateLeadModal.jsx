import React, { useEffect, useState } from "react";
import api from "../../lib/api";
import toast from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import PhoneInput from "../../components/ui/PhoneInput";
import * as Yup from "yup";
import { validateEmail } from "../../utils/emailValidation";
import { getIndustryDrd } from "../../services/industryService";
import FormSelectInput from "../../components/ui/FormSelectInput";
import FormTextInput from "../../components/ui/FormTextInput";
import AddUpdateTags from "./AddUpdateTags";

const initialFormState = {
  lead_number: "",
  first_name: "",
  last_name: "",
  phone: "",
  alternate_phone: "",
  email: "",
  industry_id: "",
  job_category_id: "",
  tags: [],
};

export default function AddUpdateLeadModal({
  isOpen,
  onClose,
  leadId = null,
  onSuccess,
  modalType = "create",
  title,
  saveButtonText,
  cancelButtonRef,
}) {
  const isEditMode = modalType === "edit" && !!leadId;

  const [formData, setFormData] = useState(initialFormState);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(!!leadId);
  const [industries, setIndustries] = useState([]);
  const [jobCategory, setJobCategories] = useState([]);

  // Track the id we have already initialized loading for
  const [loadingLeadId, setLoadingLeadId] = useState(leadId || null);

  // Effective flag to decide when to show skeleton
  const showLeadSkeleton =
    isEditMode && (isLoading || loadingLeadId !== leadId);

  const validationSchema = () =>
    Yup.object().shape({
      first_name: Yup.string().required("First Name is required"),
      last_name: Yup.string().required("Last Name is required"),
      email: Yup.string()
        .required("Email is required")
        .test(
          "valid-email",
          "Invalid email format. Must include a valid domain (e.g., example@gmail.com, info@company.com)",
          function (value) {
            if (!value) return true;
            const error = validateEmail(value, false);
            return error === null;
          }
        ),
      phone: Yup.string()
        .required("Phone number is required")
        .test(
          "max-digits",
          "Phone number must be less than 20 digits",
          function (value) {
            if (!value) return true;
            const digitCount = (value.match(/\d/g) || []).length;
            return digitCount < 20;
          }
        ),
      alternate_phone: Yup.string().test(
        "max-digits",
        "Alternate phone number must be less than 20 digits",
        function (value) {
          if (!value) return true;
          const digitCount = (value.match(/\d/g) || []).length;
          return digitCount < 20;
        }
      ),
      industry_id: Yup.string().required("Industry is required"),
      job_category_id: Yup.string(),
    });

  const getJobCategory = async (industryId = formData?.industry_id) => {
    if (!industryId) {
      setJobCategories([]);
      return;
    }
    try {
      const response = await api.get(
        `job_helpers/job_category/drd/${industryId}`
      );
      if (response.status === 200 || response.status === 201) {
        setJobCategories(response?.data?.data || []);
      } else {
        setJobCategories([]);
        toast.error("Failed to fetch job categories");
      }
    } catch (err) {
      console.error("Error fetching job categories:", err);
      toast.error(
        err?.response?.data?.message ||
          "An error occurred while fetching job categories"
      );
      setJobCategories([]);
    }
  };

  const fetchIndustryDrd = async () => {
    try {
      const res = await getIndustryDrd();
      if (res.status === 200 && res.data?.success) {
        const industriesList =
          res.data?.data?.industries || res.data?.data || [];
        setIndustries(industriesList);
      } else {
        toast.error("Failed to fetch industries");
      }
    } catch (err) {
      console.error("Error fetching industries:", err);
      const errorMessage =
        err?.response?.data?.message || "Failed to fetch industries";
      toast.error(errorMessage);
    }
  };

  const resetForm = () => {
    setFormData(initialFormState);
    setErrors({});
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await validationSchema().validate(formData, {
        abortEarly: false,
      });
      
      // Prepare payload - only include job_category_id if it has a value
      const payload = { ...formData };
      if (!payload.job_category_id || (typeof payload.job_category_id === 'string' && payload.job_category_id.trim() === "")) {
        delete payload.job_category_id;
      }
      // Remove lead_number from payload
      delete payload.lead_number;
      
      const response = await api.post("lead", payload);
      if (response.status === 200 || response.status === 201) {
        toast.success("Lead created successfully");
        resetForm();
        onSuccess?.();
        onClose();
      } else {
        toast.error("Failed to create Lead");
      }
    } catch (err) {
      if (err.name === "ValidationError") {
        const yupErrors = {};
        err.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
        });
        setErrors(yupErrors);
      } else {
        const apiErrors = err.response?.data;
        const apiErrorObj = {};

        if (apiErrors?.error && Array.isArray(apiErrors.error)) {
          apiErrors.error.forEach((err) => {
            if (typeof err === "object") {
              Object.entries(err).forEach(([field, msg]) => {
                apiErrorObj[field] = msg;
              });
            } else if (typeof err === "string") {
              if (!apiErrorObj.general) {
                apiErrorObj.general = err;
              }
            }
          });

          const errorMessages = Object.values(apiErrorObj)
            .filter((msg, index, arr) => arr.indexOf(msg) === index)
            .join(", ");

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
        } else if (apiErrors?.status === "error" && apiErrors.errors) {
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
        } else if (
          apiErrors?.error &&
          typeof apiErrors.error === "object" &&
          !Array.isArray(apiErrors.error)
        ) {
          Object.entries(apiErrors.error).forEach(([field, msg]) => {
            apiErrorObj[field] = msg;
          });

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
        } else {
          const errorMessage =
            apiErrors?.message || apiErrors?.error || "Failed to create Lead";
          apiErrorObj.general = errorMessage;
          setErrors(apiErrorObj);

          if (apiErrors?.message && apiErrors?.error) {
            const errorText =
              typeof apiErrors.error === "string"
                ? apiErrors.error
                : JSON.stringify(apiErrors.error);
            toast.error(`${apiErrors.message}: ${errorText}`);
          } else {
            toast.error(errorMessage);
          }
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});
    try {
      await validationSchema().validate(formData, {
        abortEarly: false,
      });

      // Prepare payload - only include job_category_id if it has a value
      const payload = { ...formData };
      if (!payload.job_category_id || (typeof payload.job_category_id === 'string' && payload.job_category_id.trim() === "")) {
        delete payload.job_category_id;
      }
      // Remove lead_number from payload
      delete payload.lead_number;

      const response = await api.put(`lead/${leadId}`, payload);
      if (response.status === 200 || response.status === 201) {
        toast.success("Lead updated successfully");
        onSuccess?.();
        onClose();
      } else {
        toast.error("Failed to update lead");
      }
    } catch (error) {
      if (error.name === "ValidationError") {
        const yupErrors = {};
        error.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
        });
        setErrors(yupErrors);
      } else {
        const apiErrors = error.response?.data;
        const apiErrorObj = {};

        if (apiErrors?.error && Array.isArray(apiErrors.error)) {
          apiErrors.error.forEach((err) => {
            if (typeof err === "object") {
              Object.entries(err).forEach(([field, msg]) => {
                apiErrorObj[field] = msg;
              });
            } else if (typeof err === "string") {
              if (!apiErrorObj.general) {
                apiErrorObj.general = err;
              }
            }
          });

          const errorMessages = Object.values(apiErrorObj)
            .filter((msg, index, arr) => arr.indexOf(msg) === index)
            .join(", ");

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
        } else if (apiErrors?.status === "error" && apiErrors.errors) {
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
        } else if (
          apiErrors?.error &&
          typeof apiErrors.error === "object" &&
          !Array.isArray(apiErrors.error)
        ) {
          Object.entries(apiErrors.error).forEach(([field, msg]) => {
            apiErrorObj[field] = msg;
          });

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
        } else {
          const errorMessage =
            apiErrors?.message || apiErrors?.error || "Failed to update lead";
          apiErrorObj.general = errorMessage;
          setErrors(apiErrorObj);

          if (apiErrors?.message && apiErrors?.error) {
            const errorText =
              typeof apiErrors.error === "string"
                ? apiErrors.error
                : JSON.stringify(apiErrors.error);
            toast.error(`${apiErrors.message}: ${errorText}`);
          } else {
            toast.error(errorMessage);
          }
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadLeadData = async () => {
    if (!leadId) return;

    try {
      setIsLoading(true);
      setLoadingLeadId(leadId);
      await fetchIndustryDrd();

      const response = await api.get(`lead/${leadId}`);
      if (response.status === 200 || response.status === 201) {
        const leadData = response?.data?.data;
        const industryId = leadData?.industry_id?._id;
        const jobCategoryId = leadData?.job_category_id?._id || "";

        setFormData((prev) => ({
          ...prev,
          industry_id: industryId || "",
          job_category_id: jobCategoryId,
        }));

        if (industryId) {
          await getJobCategory(industryId);
        } else {
          setJobCategories([]);
        }

        setFormData((prev) => ({
          ...prev,
          lead_number: leadData?.lead_number || "",
          first_name: leadData?.first_name || "",
          last_name: leadData?.last_name || "",
          phone: leadData?.phone || "",
          alternate_phone: leadData?.alternate_phone || "",
          email: leadData?.email || "",
          tags: leadData?.tags || [],
        }));

        setErrors({});
      } else {
        toast.error("Failed to load data. Please try again.");
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("An error occurred while fetching data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      resetForm();
      setJobCategories([]);
      return;
    }

    const fetchInitialData = async () => {
      await fetchIndustryDrd();

      if (leadId) {
        await loadLeadData();
      }
    };
    fetchInitialData();
  }, [isOpen, leadId]);

  useEffect(() => {
    if (formData.industry_id) {
      getJobCategory(formData.industry_id);
    }
  }, [formData.industry_id]);

  return (
    <Modal
      open={!isOpen}
      cancelButtonRef={cancelButtonRef}
      handleModal={onClose}
      handleModalSubmit={isEditMode ? handleUpdate : handleCreate}
      isLoading={isSubmitting}
      modalType={modalType}
      saveButtonText={saveButtonText}
      className="max-w-4xl"
      title={title}
    >
      {errors.general && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 text-red-700 dark:text-red-400 text-sm rounded">
          {errors.general}
        </div>
      )}
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-6">
            {/* Basic Information */}
            <div>
              <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
                Basic Information
              </h4>
              {showLeadSkeleton ? (
                <div className="space-y-4 animate-pulse">
                  {[...Array(3)].map((_, idx) => (
                    <div key={idx}>
                      <div className="h-3 w-24 mb-2 bg-gray-200 dark:bg-gray-700 rounded" />
                      <div className="h-[35px] w-full bg-gray-200 dark:bg-gray-700 rounded-md" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  <FormTextInput
                    name="first_name"
                    label="First Name"
                    required
                    errors={errors}
                    value={formData.first_name || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, first_name: e.target.value })
                    }
                    placeholder="Enter First Name"
                  />
                  <FormTextInput
                    name="last_name"
                    label="Last Name"
                    required
                    errors={errors}
                    value={formData.last_name || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, last_name: e.target.value })
                    }
                    placeholder="Enter Last Name"
                  />
                  <FormTextInput
                    name="email"
                    label="Email"
                    required
                    errors={errors}
                    value={formData.email || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="example@gmail.com"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right side - Tags */}
          <div>
            <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
              Tags
            </h4>
            {showLeadSkeleton ? (
              <div className="animate-pulse">
                <div className="h-[42px] w-full bg-gray-200 dark:bg-gray-700 rounded-md mb-4" />
                <div className="space-y-2">
                  {[...Array(3)].map((_, idx) => (
                    <div
                      key={idx}
                      className="h-8 w-20 bg-gray-200 dark:bg-gray-700 rounded"
                    />
                  ))}
                </div>
              </div>
            ) : (
              <AddUpdateTags formData={formData} setFormData={setFormData} />
            )}
          </div>
        </div>
        <div className="space-y-3">
          {/* Contact Information */}
          <div className="">
            <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
              Contact Information
            </h4>
            {showLeadSkeleton ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 animate-pulse">
                {[...Array(2)].map((_, idx) => (
                  <div key={idx}>
                    <div className="h-3 w-24 mb-2 bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-[35px] w-full bg-gray-200 dark:bg-gray-700 rounded-md" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                <PhoneInput
                  name="phone"
                  label="Phone"
                  required
                  defaultIso="us"
                  value={formData.phone}
                  onChange={(value) => {
                    setFormData({ ...formData, phone: value || "" });
                    if (errors.phone) {
                      setErrors({ ...errors, phone: null });
                    }
                  }}
                  error={errors.phone}
                  placeholder="Enter phone number"
                />
                <PhoneInput
                  name="alternate_phone"
                  label="Alternate Phone"
                  defaultIso="us"
                  value={formData.alternate_phone}
                  onChange={(value) => {
                    setFormData({
                      ...formData,
                      alternate_phone: value || "",
                    });
                    if (errors.alternate_phone) {
                      setErrors({ ...errors, alternate_phone: null });
                    }
                  }}
                  error={errors.alternate_phone}
                  placeholder="Enter alternate phone number"
                />
              </div>
            )}
          </div>

          {/* Additional Information */}
          <div className="">
            <h4 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
              Additional Information
            </h4>
            {showLeadSkeleton ? (
              <div className="space-y-3 animate-pulse grid grid-cols-1 md:grid-cols-2 gap-3">
                {[...Array(2)].map((_, idx) => (
                  <div key={idx}>
                    <div className="h-3 w-24 mb-2 bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-[35px] w-full bg-gray-200 dark:bg-gray-700 rounded-md" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormSelectInput
                  name="industry_id"
                  label="Industry"
                  options={industries}
                  valueProp="_id"
                  labelProp="name"
                  value={formData.industry_id}
                  onChange={async (val) => {
                    setFormData((prev) => ({
                      ...prev,
                      industry_id: val,
                      job_category_id: "",
                    }));
                    await getJobCategory(val);
                  }}
                  errors={errors}
                  required
                  defaultOption="Select Industry"
                />
                <FormSelectInput
                  name="job_category_id"
                  label="Job Category"
                  options={jobCategory}
                  valueProp="_id"
                  labelProp="name"
                  value={formData.job_category_id}
                  onChange={(val) =>
                    setFormData({ ...formData, job_category_id: val })
                  }
                  errors={errors}
                  disabled={!formData.industry_id}
                  defaultOption="Select Job Category"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
