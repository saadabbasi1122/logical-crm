import React, { useEffect, useState, useMemo, useRef } from "react";
import api from "../../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import { Button } from "../../../components/ui/button";
import Modal from "../../../components/ui/Modal";
import { usersAdvSearchDrd } from "../../../services/usersServices";
import { BadgeCheck, Edit, Trash, Plus } from "lucide-react";
import "react-phone-number-input/style.css";
import dayjs from "dayjs";
import * as Yup from "yup";
import FormSelectInput from "../../../components/ui/FormSelectInput";
import FormTextInput from "../../../components/ui/FormTextInput";
import exportReport from "../../../components/exportReport";
import { get_dids_actions } from "../../../features/didsActionSlice";
import { useSelector, useDispatch } from "react-redux";
import DidsActionsSelect from "./DidsActionsSelect";
import MUIDataTable from "../../../components/DataTable/muigrid";
import PageHeader from "../../../components/PageHeader";
const settings = JSON.parse(localStorage.getItem("global_settings"));

export default function DidListing() {
  const dispatch = useDispatch();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [usersDrd, setUsersDrd] = useState([]);
  const [totalRows, setTotalRows] = useState(null);
  const { did_actions } = useSelector((state) => state.didsActions);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });

  const [apiPayload, setApiPayload] = useState({
    enabled: "",
    domain: "",
    limit: paginationModel?.pageSize,
    page: paginationModel?.page,
  });
  // Modal states
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showNewModal, setshowNewModal] = useState(false);

  const [modalType, setModalType] = useState("");
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    destination: "",
    caller_id_name: "",
    caller_id_number: "",
    destination_action: [],
    did_action_key: "",
  });

  const cancelButtonRef = useRef(null);
  useEffect(() => {
    dispatch(get_dids_actions());
    // eslint-disable-next-line
  }, []);

  const getListing = async (filter) => {
    setLoading(true);
    try {
      const response = await api.get("call_center/did", {
        params: {
          limit: filter?.perPage || apiPayload.limit,
          page: filter?.page || apiPayload.page,
          ...(apiPayload.enabled != "" && { enabled: apiPayload.enabled }),
          ...(apiPayload.domain != "" && { domain: apiPayload.domain }),
        },
      });
      if (response.status === 200 || response.status === 201) {
        setTotalRows(response?.data?.data?.data?.pagination || 0);
        setRecords(response?.data?.data?.data?.data);
      } else {
        setRecords([]);
        toast.error("Failed to fetch DIDs");
      }
    } catch (err) {
      console.error("Error fetching DIDs:", err);
      toast.error(err?.response?.data?.message || "Failed to fetch DIDs");
    } finally {
      setLoading(false);
    }
  };

  const getUsersAdvSearchDrd = async () => {
    try {
      const payload = {
        filters: {
          groupOp: "AND",
          rules: [
            {
              field: "dialer_user_info.extension_uuid",
              op: "isNotEmpty",
              data: null,
            },
          ],
        },
      };
      const response = await usersAdvSearchDrd(payload);
      if (response.status === 200 || response.status === 201) {
        const userOptions = response?.data?.data?.users?.map((user) => ({
          name: `${user?.personalInfo?.firstName} ${user?.personalInfo?.lastName}`,
          _id: user?.dialer_user_info?.user_uuid,
        }));
        setUsersDrd(userOptions);
      } else {
        setUsersDrd([]);
        toast.error("Failed to fetch users");
      }
    } catch (err) {
      console.error("Error fetching countries:", err);
      toast.error(
        err?.response?.data?.message ||
          "An error occurred while fetching countries"
      );
    }
  };
  useEffect(() => {
    getUsersAdvSearchDrd();
  }, []);

  // Helper function to refresh industries with a slight delay
  const refreshListing = () => {
    // Add a small delay to ensure server has processed the change
    setTimeout(() => {
      getListing();
    }, 300);
  };

  useEffect(() => {
    getListing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const validationSchema = () =>
    Yup.object().shape({
      destination: Yup.string()
        .required("DID number is required")
        .test(
          "is-11-digits",
          "Please enter a valid 11-digit number",
          function (value) {
            if (!value) return false;
            return /^\d{11}$/.test(value); // Ensures exactly 11 digits
          }
        )
        .test(
          "not-empty",
          "DID number is required",
          (value) => value && value.trim().length > 0
        ),
      caller_id_name: Yup.string().required("Caller ID Name is required"),
      caller_id_number: Yup.string().required("Caller ID Number is required"),
      did_action_key: Yup.string().required("Action is required"),
    });

  // Create Lead
  const handleCreate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});
    const actionData = Object.values(did_actions)
      .flat()
      .find((item) => item.id === formData?.did_action_key);
    const payload = {
      ...formData,
      destination_action: [
        {
          destination_app: "transfer",
          destination_data:
            actionData?.extension + " XML " + settings?.value?.domain,
        },
      ],
    };
    delete payload.did_action_key;
    try {
      await validationSchema(editingRecord).validate(formData, {
        abortEarly: false,
      });
      const response = await api.post("call_center/did", payload);
      if (response.status === 200 || response.status === 201) {
        toast.success("DID created successfully");
        closeNewModal();
        resetForm();
        refreshListing();
      } else {
        toast.error("Failed to create DIDs");
      }
    } catch (err) {
      if (err.name === "ValidationError") {
        // Handle Yup validation errors
        const yupErrors = {};
        err.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
        });
        setErrors(yupErrors);
      } else {
        // Handle API or other errors
        console.error("Error creating DIDs:", err);

        if (
          err.response?.data?.status === "error" &&
          err.response?.data?.errors
        ) {
          const validationErrors = err.response.data.errors;
          // Show all validation errors at the top of the form
          const errorMessage = validationErrors.join(", ");
          setErrors({ general: errorMessage });
          validationErrors.forEach((error) => toast.error(error));
        } else {
          const errorMessage =
            err.response?.data?.message || "Failed to create DIDs";
          setErrors({ general: errorMessage });
          toast.error(errorMessage);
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
    const actionData = Object.values(did_actions)
      .flat()
      .find((item) => item.id === formData?.did_action_key);
    const payload = {
      ...formData,
      destination_action: [
        {
          destination_app: "transfer",
          destination_data:
            actionData?.extension + " XML " + settings?.value?.domain,
        },
      ],
    };
    delete payload.did_action_key;
    try {
      await validationSchema(editingRecord).validate(formData, {
        abortEarly: false,
      });

      const response = await api.put(
        `call_center/did/${editingRecord?.destination_uuid}`,
        payload
      );
      if (response.status === 200 || response.status === 201) {
        toast.success("DID updated successfully");
        closeUpdateModal();
        resetForm();
        refreshListing();
      } else {
        toast.error("Failed to update DIDs");
      }
    } catch (error) {
      if (error.name === "ValidationError") {
        const yupErrors = {};
        error.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
        });
        setErrors(yupErrors);
      } else if (
        error.response?.data?.status === "error" &&
        error.response?.data?.errors
      ) {
        const validationErrors = error.response.data.errors;
        validationErrors.forEach((err) => toast.error(err));
        setErrors({ general: error.response.data.message });
      } else {
        toast.error(error.response?.data?.message || "Failed to update DIDs");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      destination: "",
      caller_id_name: "",
      caller_id_number: "",
      destination_action: [],
      did_action_key: "",
    });
    setErrors({});
  };

  // Modal handlers
  const openNewModal = async () => {
    if (showUpdateModal) closeUpdateModal();
    if (showDeleteModal) closeDeleteModal();
    setFormData((prev) => ({
      ...prev,
      caller_id_number: "",
    }));
    setModalType("Add");
    setEditingRecord(null);
    resetForm();
    setshowNewModal(true);
  };

  const closeNewModal = () => {
    setshowNewModal(false);
    resetForm();
  };

  const openUpdateModal = async (record) => {
    if (showNewModal) closeNewModal();
    if (showDeleteModal) closeDeleteModal();
    setLoading(true);
    // Now set the rest of the form data
    try {
      setLoading(true);
      const response = await api.get(
        `call_center/did/${record?.destination_uuid}`
      );
      if (response.status === 200 || response.status === 201) {
        const didData = response?.data?.data?.data;
        // Set the editing record
        setEditingRecord(didData);
        // Now set the rest of the form data
        const getExtension =
          didData?.destination_actions?.[0]?.destination_data?.split(" ")[0];
        const fetchActionRed = Object.values(did_actions)
          .flat()
          .find((item) => item.extension === String(getExtension));
        setFormData((prev) => ({
          ...prev,
          destination: didData?.destination_number,
          caller_id_name: didData?.destination_caller_id_name,
          caller_id_number: didData?.destination_caller_id_number || "",
          destination_action: didData?.destination_actions,
          did_action_key: fetchActionRed?.id,
        }));

        setModalType("edit");
        setErrors({});
        setShowUpdateModal(true);
      } else {
        toast.error("Failed to load data. Please try again.");
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("An error occurred while fetching data.");
    } finally {
      setLoading(false);
    }
    setModalType("edit");
    setErrors({});
    setShowUpdateModal(true);
    setLoading(false);
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    resetForm();
  };

  const closeDeleteModal = () => {
    setEditingRecord(null);
    setShowDeleteModal(false);
  };

  // DataTable helpers
  const DidsMap = useMemo(() => {
    const map = {};
    if (Array.isArray(records)) {
      records.forEach((record) => {
        if (record && record._id) {
          map[record._id] = record;
        }
      });
    }
    return map;
  }, [records]);

  const renderActions = (record) => {
    if (!record) {
      return <div className="flex items-center justify-center gap-2">-</div>;
    }

    return (
      <div className="flex items-center justify-start gap-2">
        <button
          onClick={() => openUpdateModal(record)}
          className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
          title="Edit DIDs"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={() => openDeleteModal(record)}
          className="p-1.5 cursor-pointer text-red-600 hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
          title="Delete CC Queue"
        >
          <Trash className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const openDeleteModal = (record) => {
    setEditingRecord(record);
    if (showUpdateModal) closeUpdateModal();
    setShowDeleteModal(true);
  };

  const customExportData = () => {
    if (!Array.isArray(records)) return [];
    const headers = [
      "Sr#",
      "DID Number",
      "Caller ID Name",
      "Caller ID Number",
      "Destination Type",
      "Created At",
    ];
    const dataToExport = records?.map((record, index) => ({
      serial: index + 1,
      destination_number: record?.destination_number || "-",
      destination_caller_id_name: record?.destination_caller_id_name || "-",
      destination_caller_id_number: record?.destination_caller_id_number || "-",
      destination_type: record?.destination_type || "-",
      createdAt: record.insert_date
        ? dayjs(record.insert_date).format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `DidListing_${dayjs().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Dids Report");
  };

  const handleDeleteDid = async (e) => {
    e.preventDefault();
    if (!editingRecord || !editingRecord.destination_uuid) return;

    setIsSubmitting(true);
    try {
      const response = await api.delete(
        `call_center/did/${editingRecord.destination_uuid}`
      );

      if (response?.data?._id) {
        toast.success("DID deleted successfully");
        closeDeleteModal();
        getListing();
      } else if (
        response?.data?.message?.includes("successfully") ||
        (typeof response?.data === "object" &&
          Object.keys(response?.data).length === 0)
      ) {
        toast.success(response?.data?.message || `DID deleted successfully`);
        closeDeleteModal();
        getListing();
      } else {
        toast.error(response?.data?.message || "Failed to delete DID");
      }
    } catch (err) {
      console.error("Error deleting DID:", err);

      if (err.response?.data?.error) {
        toast.error(err.response.data.error);
      } else if (err.response?.data?.message) {
        toast.error(err.response.data.message || "Failed to delete DID");
      } else {
        toast.error("Failed to delete DID");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        return renderActions(params.row.records);
      },
      minWidth: 100,
      filterable: false,
    },
    {
      headerName: "DID Number",
      field: "destination_number",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Caller ID Name",
      field: "destination_caller_id_name",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Caller ID Number",
      field: "destination_caller_id_number",
      flex: 1,
      pinnable: true,
      minWidth: 200,
    },
    {
      headerName: "Destination Type",
      field: "destination_type",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Created At",
      field: "createdAt",
      flex: 1,
      minWidth: 200,
      sortable: true,
      filterable: false,
      type: "date",
      valueGetter: (params) => new Date(params?.row?.createdAt),
      sortComparator: (v1, v2, row1, row2) => {
        const date1 = new Date(row1.value);
        const date2 = new Date(row2.value);
        return date1 - date2;
      },
      renderCell: (params) => {
        const rawDate = params?.row?.createdAt;
        if (rawDate) {
          return rawDate;
        }
        return "";
      },
    },
  ];

  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  };
  const handlePageChange = (params) => {
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
    getListing({
      page: +params.page + 1,
      perPage: params.pageSize,
    });
  };
  const listings = records?.filter((record) => {
    const searchTextLower = searchText.toLowerCase();

    const matchesSearch = (value) => {
      if (value == null) return false;

      if (typeof value === "string" || typeof value === "number") {
        return value.toString().toLowerCase().includes(searchTextLower);
      }

      if (Array.isArray(value)) {
        return value.some((item) => matchesSearch(item));
      }

      if (typeof value === "object") {
        return Object.values(value).some((val) => matchesSearch(val));
      }

      return false;
    };

    return matchesSearch(record);
  });

  return (
    <div>
      <Toaster />
      <PageHeader
        onClick={openNewModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <BadgeCheck className="w-6 h-6" /> DIDs Management
          </span>
        }
        handleRefresh={getListing}
        exportButton={{ enabled: true, onClick: customExportData }}
      />
      <div className="bg-white my-3 border border-gray-200 dark:border-gray-700 rounded">
        <MUIDataTable
          columnDefs={columnDefs}
          items={listings?.map((record, index) => {
            let counter = index + 1;
            const {
              destination_number,
              destination_caller_id_name,
              destination_caller_id_number,
              destination_type,
              createdAt,
            } = record;
            return {
              records: record,
              counter,
              destination_number,
              destination_caller_id_name,
              destination_caller_id_number,
              destination_type,
              createdAt: createdAt
                ? dayjs(createdAt).format("ddd, MMM D, YYYY h:mm A")
                : "-",
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={totalRows?.totalPages}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
          maxRowsPerPage={100}
        />
      </div>
      {(showNewModal || showUpdateModal) && (
        <Modal
          open={!(showNewModal || showUpdateModal)}
          cancelButtonRef={cancelButtonRef}
          handleModal={showUpdateModal ? closeUpdateModal : closeNewModal}
          handleModalSubmit={modalType === "edit" ? handleUpdate : handleCreate}
          isLoading={isSubmitting}
          modalType={modalType === "edit" ? "edit" : "create"}
          saveButtonText={modalType === "edit" ? "Update DIDs" : "Create DIDs"}
          className="max-w-4xl"
          title={
            modalType === "edit" ? (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Edit DIDs
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Create New DIDs
              </span>
            )
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          {modalType === "edit" && editingRecord?.destination && (
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
              Editing: {editingRecord.destination}
            </p>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormTextInput
                    name="destination"
                    label="DID Number"
                    required
                    errors={errors}
                    value={formData.destination || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, destination: e.target.value })
                    }
                    placeholder="Enter DID Number"
                    type="number"
                  />
                  <FormTextInput
                    name="caller_id_name"
                    label="Caller ID Name"
                    required
                    errors={errors}
                    value={formData.caller_id_name || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        caller_id_name: e.target.value,
                      })
                    }
                    placeholder="Enter Caller ID Name"
                  />
                  <FormTextInput
                    name="caller_id_number"
                    label="Caller ID Number"
                    required
                    errors={errors}
                    value={formData.caller_id_number || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        caller_id_number: e.target.value,
                      })
                    }
                    placeholder="Enter Caller ID Number"
                  />
                  <div className="mb-3">
                    <DidsActionsSelect
                      errors={errors}
                      name="did_action_key"
                      label="Actions"
                      options={did_actions}
                      required
                      value={formData.did_action_key}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          did_action_key: e.target.value,
                        });
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}
      {showDeleteModal && editingRecord?.destination_uuid && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDeleteDid}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete DID"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the DID Number{" "}
            <span className="font-semibold">
              "{editingRecord?.destination_number}"
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
