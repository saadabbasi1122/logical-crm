import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import FormSelectInput from "../../components/ui/FormSelectInput";
import * as Yup from "yup";
import {
  createUserLoginThirdParty,
  updateUserLoginThirdParty,
  getUserLoginThirdPartyById,
} from "../../services/userLoginThirdPartyService";
import {
  getThirdParties,
  getThirdPartyById,
} from "../../services/thirdPartyService";

export default function AddUpdateUserLoginThirdPartyModal({
  isOpen,
  onClose,
  onSuccess,
  userLoginThirdParty,
  mode = "add", // "add" or "update"
}) {
  const [formData, setFormData] = useState({
    third_party_system_id: "",
    token: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [thirdPartySystems, setThirdPartySystems] = useState([]);
  const [loadingThirdParties, setLoadingThirdParties] = useState(false);
  const [fetchingData, setFetchingData] = useState(false);

  const validationSchema = Yup.object({
    third_party_system_id: Yup.string().required(
      "Third Party System is required"
    ),
    token: Yup.string().required("Token is required"),
  });

  useEffect(() => {
    if (isOpen) {
      fetchThirdPartySystems();
    }
  }, [isOpen]);

  const fetchThirdPartySystems = async () => {
    setLoadingThirdParties(true);
    try {
      const response = await getThirdParties({
        page: 1,
        limit: 25,
      });

      if (response.status === 200 || response.status === 201) {
        const responseData = response?.data?.data || response?.data;
        setThirdPartySystems(responseData?.records || []);
      }
    } catch (error) {
      console.error("Error fetching third party systems:", error);
      toast.error("Failed to fetch third party systems");
    } finally {
      setLoadingThirdParties(false);
    }
  };

  useEffect(() => {
    if (mode === "update" && userLoginThirdParty && isOpen) {
      fetchUserLoginThirdPartyById();
    } else if (mode === "add" && isOpen) {
      resetForm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userLoginThirdParty?._id, isOpen, mode]);

  const fetchUserLoginThirdPartyById = async () => {
    if (!userLoginThirdParty?._id) {
      toast.error("User login third party ID not found");
      return;
    }

    setFetchingData(true);
    try {
      const response = await getUserLoginThirdPartyById(userLoginThirdParty._id);
      if (response.status === 200 || response.status === 201) {
        const data = response?.data?.data || response?.data;
        const thirdPartySystemId =
          data.third_party_system_id?._id ||
          data.third_party_system_id ||
          "";

        // Fetch third party system details to add to dropdown if not present
        if (thirdPartySystemId) {
          fetchThirdPartySystemForDropdown(thirdPartySystemId);
        }

        setFormData({
          third_party_system_id: thirdPartySystemId,
          token: data.token || "",
        });
      }
    } catch (error) {
      console.error("Error fetching user login third party by ID:", error);
      toast.error(
        error?.response?.data?.message ||
          "Failed to fetch user login third party details"
      );
      // Fallback to using the prop data if API call fails
      const thirdPartySystemId =
        userLoginThirdParty.third_party_system_id?._id ||
        userLoginThirdParty.third_party_system_id ||
        "";
      setFormData({
        third_party_system_id: thirdPartySystemId,
        token: userLoginThirdParty.token || "",
      });
    } finally {
      setFetchingData(false);
    }
  };

  const fetchThirdPartySystemForDropdown = async (id) => {
    try {
      const response = await getThirdPartyById(id);
      if (response.status === 200 || response.status === 201) {
        const thirdPartyData = response?.data?.data || response?.data || {};
        // If the fetched third party is not in the list, add it
        setThirdPartySystems((prev) => {
          const exists = prev.some((item) => item._id === id);
          if (!exists && thirdPartyData._id) {
            return [...prev, thirdPartyData];
          }
          return prev;
        });
      }
    } catch (error) {
      console.error("Error fetching third party system for dropdown:", error);
      // Don't show error toast as it's not critical
    }
  };

  const handleChange = (field) => (e) => {
    const value = e && e.target ? e.target.value : e; // Handle both event and direct value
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

      // Prepare API payload
      const payload = {
        third_party_system_id: formData.third_party_system_id,
        token: formData.token,
      };

      // Call real API
      let response;
      if (mode === "add") {
        response = await createUserLoginThirdParty(payload);
        toast.success(
          response?.data?.message ||
            "User login third party integration created successfully"
        );
      } else {
        response = await updateUserLoginThirdParty(
          userLoginThirdParty._id || userLoginThirdParty.id,
          payload
        );
        toast.success(
          response?.data?.message ||
            "User login third party integration updated successfully"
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
            ? "Failed to add user login third party integration"
            : "Failed to update user login third party integration");
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      third_party_system_id: "",
      token: "",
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
        ? "Add User Login Third Party Integration"
        : "Update User Login Third Party Integration"}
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
            <FormSelectInput
              label="Third Party System"
              name="third_party_system_id"
              value={formData.third_party_system_id}
              onChange={handleChange("third_party_system_id")}
              options={thirdPartySystems}
              valueProp="_id"
              labelProp="name"
              errors={errors}
              required={true}
              disabled={loadingThirdParties}
              defaultOption="Select Third Party System"
            />
          </div>

          <div className="grid grid-cols-1 gap-4">
            <FormTextInput
              label="Token"
              name="token"
              value={formData.token}
              onChange={handleChange("token")}
              errors={errors}
              placeholder="Enter token"
              required
            />
          </div>
        </div>
      </Modal>
    </>
  );
}
