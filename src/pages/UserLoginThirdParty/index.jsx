import React, { useState, useEffect, useRef } from "react";
import { toast, Toaster } from "react-hot-toast";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import usePermissions from "../../lib/userPermission";
import exportReport from "../../components/exportReport";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import FormSelectInput from "../../components/ui/FormSelectInput";
import { Edit, Trash, LogIn, ArrowUpRightIcon, Plus } from "lucide-react";
import * as Yup from "yup";
import {
  getUserLoginThirdParties,
  deleteUserLoginThirdParty,
  createUserLoginThirdParty,
  updateUserLoginThirdParty,
  getUserLoginThirdPartyById,
} from "../../services/userLoginThirdPartyService";
import {
  getThirdParties,
  getThirdPartyById,
} from "../../services/thirdPartyService";

export default function UserLoginThirdParty() {
  const [userLoginThirdParties, setUserLoginThirdParties] = useState({
    records: [],
    totalItems: 0,
  });
  const [loading, setLoading] = useState(true);
  const { hasPermission } = usePermissions();
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // "add" or "update"
  const [selectedUserLoginThirdParty, setSelectedUserLoginThirdParty] =
    useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    third_party_system_id: "",
    token: "",
  });
  const [errors, setErrors] = useState({});
  const [thirdPartySystems, setThirdPartySystems] = useState([]);
  const [loadingThirdParties, setLoadingThirdParties] = useState(false);
  const [fetchingData, setFetchingData] = useState(false);

  const cancelButtonRef = useRef(null);

  const validationSchema = Yup.object({
    third_party_system_id: Yup.string().required(
      "Third Party System is required"
    ),
    token: Yup.string().required("Token is required"),
  });

  useEffect(() => {
    fetchUserLoginThirdParties();
  }, [paginationModel.page, paginationModel.pageSize, searchText]);

  useEffect(() => {
    if (showModal) {
      fetchThirdPartySystems();
    }
  }, [showModal]);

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

  const refreshUserLoginThirdParties = () => {
    setTimeout(() => {
      fetchUserLoginThirdParties();
    }, 300);
  };

  const fetchUserLoginThirdParties = async () => {
    setLoading(true);
    try {
      const response = await getUserLoginThirdParties({
        page: paginationModel.page,
        limit: paginationModel.pageSize,
        search: searchText || "",
      });

      if (response.status === 200 || response.status === 201) {
        // Handle response structure: { totalItems, records }
        const responseData = response?.data?.data || response?.data;
        setUserLoginThirdParties({
          totalItems:
            responseData?.totalItems || responseData?.records?.length || 0,
          records: responseData?.records || [],
        });
      } else {
        setUserLoginThirdParties({ records: [], totalItems: 0 });
        toast.error("Failed to fetch user login third parties");
      }
    } catch (error) {
      console.error("Error fetching user login third parties:", error);
      setUserLoginThirdParties({ records: [], totalItems: 0 });
      toast.error(
        error?.response?.data?.message ||
          "Failed to fetch user login third parties"
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchUserLoginThirdPartyById = async (userLoginThirdParty) => {
    if (!userLoginThirdParty?._id) {
      toast.error("User login third party ID not found");
      return;
    }

    setFetchingData(true);
    try {
      const response = await getUserLoginThirdPartyById(
        userLoginThirdParty._id
      );
      if (response.status === 200 || response.status === 201) {
        const data = response?.data?.data || response?.data;
        const thirdPartySystemId =
          data.third_party_system_id?._id || data.third_party_system_id || "";

        // Fetch third party system details to add to dropdown if not present
        if (thirdPartySystemId) {
          await fetchThirdPartySystemForDropdown(thirdPartySystemId);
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

  const resetForm = () => {
    setFormData({
      third_party_system_id: "",
      token: "",
    });
    setErrors({});
  };

  const openAddModal = () => {
    setModalMode("add");
    setSelectedUserLoginThirdParty(null);
    resetForm();
    setShowModal(true);
  };

  const openUpdateModal = async (userLoginThirdParty) => {
    setModalMode("update");
    setSelectedUserLoginThirdParty(userLoginThirdParty);
    setShowModal(true);
    await fetchUserLoginThirdPartyById(userLoginThirdParty);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedUserLoginThirdParty(null);
    resetForm();
  };

  const openDeleteModal = (userLoginThirdParty) => {
    setSelectedUserLoginThirdParty(userLoginThirdParty);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedUserLoginThirdParty(null);
  };

  const handleChange = (field) => (e) => {
    const value = e && e.target ? e.target.value : e; // Handle both event and direct value
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleCreateOrUpdate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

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
      if (modalMode === "add") {
        response = await createUserLoginThirdParty(payload);
        toast.success(
          response?.data?.message ||
            "User login third party integration created successfully"
        );
      } else {
        response = await updateUserLoginThirdParty(
          selectedUserLoginThirdParty._id || selectedUserLoginThirdParty.id,
          payload
        );
        toast.success(
          response?.data?.message ||
            "User login third party integration updated successfully"
        );
      }

      closeModal();
      fetchUserLoginThirdParties(); // Refresh the data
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
          (modalMode === "add"
            ? "Failed to add user login third party integration"
            : "Failed to update user login third party integration");
        toast.error(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!selectedUserLoginThirdParty) {
      toast.error("No user login third party selected");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await deleteUserLoginThirdParty(
        selectedUserLoginThirdParty._id || selectedUserLoginThirdParty.id
      );

      if (
        response.status === 200 ||
        response.status === 201 ||
        response.status === 204
      ) {
        toast.success(
          response?.data?.message ||
            "User login third party integration deleted successfully"
        );
        closeDeleteModal();
        fetchUserLoginThirdParties(); // Refresh the data
      } else {
        toast.error("Failed to delete user login third party integration");
      }
    } catch (error) {
      console.error("Error deleting user login third party:", error);
      toast.error(
        error?.response?.data?.message ||
          "Failed to delete user login third party integration"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (date) => {
    return date ? dayjs(date).utc().format("ddd, MMM D, YYYY h:mm A") : "-";
  };

  const customExportData = () => {
    const headers = ["Sr#", "Name", "URL", "Token"];
    const dataToExport = userLoginThirdParties?.records?.map(
      (userLoginThirdParty, index) => ({
        serial: index + 1,
        name:
          userLoginThirdParty.third_party_name ||
          userLoginThirdParty.name ||
          "-",
        url:
          userLoginThirdParty.third_party_system_id?.url ||
          userLoginThirdParty.url ||
          "-",
        token: userLoginThirdParty.token || "-",
      })
    );

    const fileName = `UserLoginThirdParty_${dayjs()
      .utc()
      .format("YYYY-MM-DD")}`;
    exportReport(
      dataToExport,
      headers,
      fileName,
      "User Login Third Party Report"
    );
  };

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        const userLoginThirdParty = params.row.records;
        return (
          <div className="flex items-center justify-center gap-1 mt-2">
            <button
              onClick={() => openUpdateModal(userLoginThirdParty)}
              className="p-1.5 text-primary hover:text-white hover:bg-primary cursor-pointer dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
              title="Edit User Login Third Party"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => openDeleteModal(userLoginThirdParty)}
              className="p-1.5 cursor-pointer text-red-600 hover:text-white dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-600 dark:bg-red-900/30 rounded-md transition-colors duration-200"
              title="Delete User Login Third Party"
            >
              <Trash className="w-4 h-4" />
            </button>
          </div>
        );
      },
      minWidth: 120,
      filterable: false,
    },
    {
      headerName: "Name",
      field: "name",
      flex: 1,
      pinnable: true,
      minWidth: 180,
      renderCell: (params) => {
        const name =
          params?.row?.records?.third_party_system_id?.name ||
          params?.row?.records?.name ||
          "";
        return name ? <span className="text-sm font-mono">{name}</span> : "-";
      },
    },
    {
      headerName: "URL",
      field: "url",
      flex: 1,
      minWidth: 250,
      renderCell: (params) => {
        const url =
          params?.row?.records?.third_party_system_id?.url ||
          params?.row?.records?.url ||
          "";
        return url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            {url}
          </a>
        ) : (
          "-"
        );
      },
    },
    {
      headerName: "Token",
      field: "token",
      flex: 1,
      minWidth: 200,
      renderCell: (params) => {
        const token = params?.row?.records?.token || "";
        return (
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono">
              {token
                ? token.length > 50
                  ? token.substring(0, 50) + "..."
                  : token
                : "-"}
            </span>
          </div>
        );
      },
    },
    {
      headerName: "Redirect URL",
      field: "redirect_url",
      flex: 1,
      minWidth: 100,
      maxWidth: 100,
      renderCell: (params) => {
        const redirectUrl =
          params?.row?.records?.third_party_system_id?.url ||
          params?.row?.records?.redirect_url ||
          "";
        return redirectUrl ? (
          <a
            href={redirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary flex items-center gap-2 hover:underline"
          >
            <div>view</div>
            <ArrowUpRightIcon className="w-4 h-4" />
          </a>
        ) : (
          "-"
        );
      },
    },
  ];

  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  };

  const handlePageChange = (params) => {
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
  };

  return (
    <div>
      <Toaster />
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <LogIn className="w-6 h-6" /> User Login Third Party Integrations
          </span>
        }
        onClick={openAddModal}
        buttonTitle="Add New"
        exportButton={{ enabled: true, onClick: customExportData }}
        handleRefresh={refreshUserLoginThirdParties}
      />
      <div className="bg-white dark:bg-gray-900 my-3 border border-gray-200 dark:border-gray-700 rounded">
        <MUIDataTable
          columnDefs={columnDefs}
          items={userLoginThirdParties?.records?.map((record, index) => {
            let counter =
              (paginationModel.page - 1) * paginationModel.pageSize + index + 1;
            return {
              records: record,
              counter,
              name: record.third_party_name || record.name || "",
              url: record.third_party_system_id?.url || record.url || "",
              token: record.token || "",
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={userLoginThirdParties?.totalItems}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="server"
          disableColumnMenu="No"
        />
      </div>

      {/* Add/Update User Login Third Party Modal */}
      {showModal && (
        <Modal
          open={!showModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeModal}
          handleModalSubmit={handleCreateOrUpdate}
          isLoading={isSubmitting || fetchingData}
          modalType={modalMode === "add" ? "create" : "edit"}
          saveButtonText={
            modalMode === "add"
              ? "Add User Login Third Party"
              : "Update User Login Third Party"
          }
          className="max-w-2xl"
          title={
            modalMode === "add" ? (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Add User Login Third Party
                Integration
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Update User Login Third Party
                Integration
              </span>
            )
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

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
      )}

      {/* Delete User Login Third Party Modal */}
      {showDeleteModal && selectedUserLoginThirdParty && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete User Login Third Party"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the user login third party
            integration{" "}
            <span className="font-semibold">
              "
              {selectedUserLoginThirdParty?.third_party_name ||
                selectedUserLoginThirdParty?.name}
              "
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
