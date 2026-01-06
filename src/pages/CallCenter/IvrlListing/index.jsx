import React, { useEffect, useState, useMemo, useRef } from "react";
import api from "../../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../../components/ui/Modal";
import { BadgeCheck, Edit, Plus } from "lucide-react";
import "react-phone-number-input/style.css";
import dayjs from "dayjs";
import * as Yup from "yup";
import FormTextInput from "../../../components/ui/FormTextInput";
import exportReport from "../../../components/exportReport";
import FormTextArea from "../../../components/ui/FormTextArea";
import MUIDataTable from "../../../components/DataTable/muigrid";
import { handleApiError } from "../../../utils/errorFormatter";
import PageHeader from "../../../components/PageHeader";
export default function IvrlListing() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [totalRows, setTotalRows] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });

  const [apiPayload, setApiPayload] = useState({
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
    ivr_menu_name: "",
    ivr_menu_extension: "",
    ivr_menu_greeting: "",
    ivr_menu_confirm_macro: "",
    ivr_menu_confirm_key: "",
    ivr_menu_tts_engine: "",
    ivr_menu_tts_voice: "",
    ivr_menu_confirm_attempts: 3,
    ivr_menu_timeout: 3000,
    ivr_menu_exit_app: "",
    ivr_menu_exit_data: "",
    ivr_menu_inter_digit_timeout: 2000,
    ivr_menu_max_failures: 3,
    ivr_menu_max_timeouts: 3,
    ivr_menu_digit_len: 1,
    ivr_menu_direct_dial: false,
    ivr_menu_ring_back: "",
    ivr_menu_cid_prefix: "",
    ivr_menu_context: "",
    ivr_menu_enabled: true,
    ivr_menu_description: "",
  });

  const cancelButtonRef = useRef(null);

  const getListing = async (filter) => {
    setLoading(true);
    try {
      const response = await api.get("call_center/ivr_menu", {
        params: {
          limit: filter?.perPage || apiPayload.limit,
          page: filter?.page || apiPayload.page,
        },
      });
      if (response.status === 200 || response.status === 201) {
        setTotalRows(response?.data?.data?.data?.pagination || 0);
        setRecords(response?.data?.data?.data);
      } else {
        setRecords([]);
        toast.error("Failed to fetch IVR   Menu");
      }
    } catch (err) {
      console.error("Error fetching IVR Menu:", err);
      toast.error(err?.response?.data?.message || "Failed to fetch IVR Menu");
    } finally {
      setLoading(false);
    }
  };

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
      ivr_menu_name: Yup.string().required("IVR Menu Name is required"),
      ivr_menu_extension: Yup.string().required(
        "IVR Menu Extension is required"
      ),
      ivr_menu_greeting: Yup.string().nullable(),
      ivr_menu_confirm_macro: Yup.string().nullable(),
      ivr_menu_confirm_key: Yup.string().nullable(),
      ivr_menu_tts_engine: Yup.string().nullable(),
      ivr_menu_tts_voice: Yup.string().nullable(),
      ivr_menu_confirm_attempts: Yup.number().integer().min(1).default(3),
      ivr_menu_timeout: Yup.number().integer().min(1000).default(3000),
      ivr_menu_exit_app: Yup.string().default(""),
      ivr_menu_exit_data: Yup.string().default(""),
      ivr_menu_inter_digit_timeout: Yup.number()
        .integer()
        .min(100)
        .default(2000),
      ivr_menu_max_failures: Yup.number().integer().min(1).default(3),
      ivr_menu_max_timeouts: Yup.number().integer().min(1).default(3),
      ivr_menu_digit_len: Yup.number().integer().min(1).default(1),
      ivr_menu_direct_dial: Yup.boolean().default(false),
      ivr_menu_ring_back: Yup.string().nullable(),
      ivr_menu_cid_prefix: Yup.string().nullable(),
      ivr_menu_context: Yup.string().required("Domain is required"),
      ivr_menu_enabled: Yup.boolean().default(true),
      ivr_menu_description: Yup.string().nullable(),
      options: Yup.array().default([]),
    });

  // Create Lead
  const handleCreate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});
    const payload = { ...formData };
    try {
      await validationSchema(editingRecord).validate(formData, {
        abortEarly: false,
      });
      const response = await api.post("call_center/ivr_menu", payload);
      if (response.status === 200 || response.status === 201) {
        toast.success("IVR menu created successfully");
        closeNewModal();
        resetForm();
        refreshListing();
      } else {
        toast.error("Failed to create IVR Menu");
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
        handleApiError(err, setErrors, "Failed to create IVR Menu");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});
    const payload = { ...formData };
    try {
      await validationSchema(editingRecord).validate(formData, {
        abortEarly: false,
      });

      const response = await api.put(
        `call_center/ivr_menu/${editingRecord?.ivr_menu_uuid}`,
        payload
      );
      if (response.status === 200 || response.status === 201) {
        toast.success("IVR menu updated successfully");
        closeUpdateModal();
        resetForm();
        refreshListing();
      } else {
        toast.error("Failed to update IVR Menu");
      }
    } catch (error) {
      if (error.name === "ValidationError") {
        const yupErrors = {};
        error.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
        });
        setErrors(yupErrors);
      } else {
        handleApiError(error, setErrors, "Failed to update IVR Menu");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      ivr_menu_name: "",
      ivr_menu_extension: "",
      ivr_menu_greeting: "",
      ivr_menu_confirm_macro: "",
      ivr_menu_confirm_key: "",
      ivr_menu_tts_engine: "",
      ivr_menu_tts_voice: "",
      ivr_menu_confirm_attempts: 3,
      ivr_menu_timeout: 3000,
      ivr_menu_exit_app: "",
      ivr_menu_exit_data: "",
      ivr_menu_inter_digit_timeout: 2000,
      ivr_menu_max_failures: 3,
      ivr_menu_max_timeouts: 3,
      ivr_menu_digit_len: 1,
      ivr_menu_direct_dial: false,
      ivr_menu_ring_back: "",
      ivr_menu_cid_prefix: "",
      ivr_menu_context: "",
      ivr_menu_enabled: true,
      ivr_menu_description: "",
    });
    setErrors({});
  };

  // Modal handlers
  const openNewModal = async () => {
    if (showUpdateModal) closeUpdateModal();
    if (showDeleteModal) closeDeleteModal();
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

    setEditingRecord(record);
    setLoading(true);
    // Now set the rest of the form data
    setFormData((prev) => ({
      ...prev,
      ivr_menu_name: record?.ivr_menu_name,
      ivr_menu_extension: record?.ivr_menu_extension,
      ivr_menu_greeting: record?.ivr_menu_greeting,
      ivr_menu_confirm_macro: record?.ivr_menu_confirm_macro,
      ivr_menu_confirm_key: record?.ivr_menu_confirm_key,
      ivr_menu_tts_engine: record?.ivr_menu_tts_engine,
      ivr_menu_tts_voice: record?.ivr_menu_tts_voice,
      ivr_menu_confirm_attempts: record?.ivr_menu_confirm_attempts,
      ivr_menu_timeout: record?.ivr_menu_timeout,
      ivr_menu_exit_app: record?.ivr_menu_exit_app,
      ivr_menu_exit_data: record?.ivr_menu_exit_data,
      ivr_menu_inter_digit_timeout: record?.ivr_menu_inter_digit_timeout,
      ivr_menu_max_failures: record?.ivr_menu_max_failures,
      ivr_menu_max_timeouts: record?.ivr_menu_max_timeouts,
      ivr_menu_digit_len: record?.ivr_menu_digit_len,
      ivr_menu_direct_dial: record?.ivr_menu_direct_dial,
      ivr_menu_ring_back: record?.ivr_menu_ring_back,
      ivr_menu_cid_prefix: record?.ivr_menu_cid_prefix,
      ivr_menu_context: record?.ivr_menu_context,
      ivr_menu_enabled: record?.ivr_menu_enabled,
      ivr_menu_description: record?.ivr_menu_description,
    }));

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
    setShowDeleteModal(false);
  };

  // DataTable helpers
  const IVRLMap = useMemo(() => {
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
    return (
      <div className="flex items-center justify-start gap-2 mt-2">
        <button
          onClick={() => openUpdateModal(record)}
          className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
          title="Edit IVRL"
        >
          <Edit className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const customExportData = () => {
    if (!Array.isArray(records)) return [];
    const headers = [
      "Sr#",
      "IVR Menu Name",
      "IVR Menu Extension",
      "Domain",
      "IVR Menu TTS Engine",
      "Created At",
    ];
    const dataToExport = records?.map((record, index) => ({
      serial: index + 1,
      ivr_menu_name: record?.ivr_menu_name || "-",
      ivr_menu_extension: record?.ivr_menu_extension || "-",
      ivr_menu_context: record?.ivr_menu_context || "-",
      ivr_menu_tts_engine: record?.ivr_menu_tts_engine || "-",
      createdAt: record.insert_date
        ? dayjs(record.insert_date).format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `IvrlListing_${dayjs().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "IVR Menu Report");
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
      headerName: "IVR Menu Name",
      field: "ivr_menu_name",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "IVR Menu Ext.",
      field: "ivr_menu_extension",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Domain",
      field: "ivr_menu_context",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "IVR Menu TTS Engine",
      field: "ivr_menu_tts_engine",
      flex: 1,
      pinnable: true,
      minWidth: 100,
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
            <BadgeCheck className="w-6 h-6" /> IVR MENU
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
              ivr_menu_name,
              ivr_menu_extension,
              ivr_menu_context,
              ivr_menu_tts_engine,
              insert_date,
            } = record;
            return {
              records: record,
              counter,
              ivr_menu_name: ivr_menu_name || "-",
              ivr_menu_extension: ivr_menu_extension || "-",
              ivr_menu_context: ivr_menu_context || "-",
              ivr_menu_tts_engine: ivr_menu_tts_engine || "-",
              createdAt: insert_date
                ? dayjs(insert_date).format("ddd, MMM D, YYYY h:mm A")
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
          saveButtonText={
            modalType === "edit" ? "Update IVR Menu" : "Create IVR Menu"
          }
          className="max-w-5xl"
          title={
            modalType === "edit" ? (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Edit IVR Menu
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Create New IVR Menu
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormTextInput
                label="IVR Menu Name "
                name="ivr_menu_name"
                required
                value={formData.ivr_menu_name}
                onChange={(e) =>
                  setFormData({ ...formData, ivr_menu_name: e.target.value })
                }
                errors={errors}
                placeholder="Enter IVR menu name"
              />
              <FormTextInput
                label="Extension "
                required
                name="ivr_menu_extension"
                value={formData.ivr_menu_extension}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_extension: e.target.value,
                  })
                }
                errors={errors}
                placeholder="Enter extension number"
              />
              <FormTextInput
                label="Domain"
                required
                name="ivr_menu_context"
                value={formData.ivr_menu_context}
                onChange={(e) =>
                  setFormData({ ...formData, ivr_menu_context: e.target.value })
                }
                errors={errors}
                placeholder="Enter domain name"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormTextInput
                label="Greeting"
                name="ivr_menu_greeting"
                value={formData.ivr_menu_greeting}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_greeting: e.target.value,
                  })
                }
                placeholder="Enter greeting message"
                errors={errors}
              />
              <FormTextInput
                label="Confirm Macro"
                name="ivr_menu_confirm_macro"
                value={formData.ivr_menu_confirm_macro}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_confirm_macro: e.target.value,
                  })
                }
                placeholder="Enter confirm macro"
                errors={errors}
              />
              <FormTextInput
                label="Confirm Key"
                name="ivr_menu_confirm_key"
                value={formData.ivr_menu_confirm_key}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_confirm_key: e.target.value,
                  })
                }
                placeholder="Enter confirm key "
                errors={errors}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormTextInput
                label="TTS Engine"
                name="ivr_menu_tts_engine"
                value={formData.ivr_menu_tts_engine}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_tts_engine: e.target.value,
                  })
                }
                placeholder="Enter TTS engine"
                errors={errors}
              />
              <FormTextInput
                label="TTS Voice"
                name="ivr_menu_tts_voice"
                value={formData.ivr_menu_tts_voice}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_tts_voice: e.target.value,
                  })
                }
                placeholder="Enter TTS voice"
                errors={errors}
              />
              <FormTextInput
                label="Exit Application"
                name="ivr_menu_exit_app"
                value={formData.ivr_menu_exit_app}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_exit_app: e.target.value,
                  })
                }
                placeholder="Enter exit application"
                errors={errors}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormTextInput
                label="Confirm Attempts"
                name="ivr_menu_confirm_attempts"
                type="number"
                min="1"
                value={formData.ivr_menu_confirm_attempts}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_confirm_attempts: parseInt(e.target.value) || 3,
                  })
                }
                errors={errors}
              />
              <FormTextInput
                label="Timeout (ms)"
                name="ivr_menu_timeout"
                type="number"
                min="1000"
                value={formData.ivr_menu_timeout}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_timeout: parseInt(e.target.value) || 3000,
                  })
                }
                errors={errors}
              />
              <FormTextInput
                label="Inter-digit Timeout (ms)"
                name="ivr_menu_inter_digit_timeout"
                type="number"
                min="100"
                value={formData.ivr_menu_inter_digit_timeout}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_inter_digit_timeout:
                      parseInt(e.target.value) || 2000,
                  })
                }
                errors={errors}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormTextInput
                label="Max Failures"
                name="ivr_menu_max_failures"
                type="number"
                min="1"
                value={formData.ivr_menu_max_failures}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_max_failures: parseInt(e.target.value) || 3,
                  })
                }
                errors={errors}
              />
              <FormTextInput
                label="Max Timeouts"
                name="ivr_menu_max_timeouts"
                type="number"
                min="1"
                value={formData.ivr_menu_max_timeouts}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_max_timeouts: parseInt(e.target.value) || 3,
                  })
                }
                errors={errors}
              />
              <FormTextInput
                label="Digit Length"
                name="ivr_menu_digit_len"
                type="number"
                min="1"
                value={formData.ivr_menu_digit_len}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_digit_len: parseInt(e.target.value) || 1,
                  })
                }
                errors={errors}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="ivr_menu_direct_dial"
                  checked={formData.ivr_menu_direct_dial}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      ivr_menu_direct_dial: e.target.checked,
                    })
                  }
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label
                  htmlFor="ivr_menu_direct_dial"
                  className="text-sm text-gray-700"
                >
                  Enable Direct Dial
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="ivr_menu_enabled"
                  checked={formData.ivr_menu_enabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      ivr_menu_enabled: e.target.checked,
                    })
                  }
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label
                  htmlFor="ivr_menu_enabled"
                  className="text-sm text-gray-700"
                >
                  Enable IVR Menu
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="ivr_menu_confirm_required"
                  checked={formData.ivr_menu_confirm_required}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      ivr_menu_confirm_required: e.target.checked,
                    })
                  }
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label
                  htmlFor="ivr_menu_confirm_required"
                  className="text-sm text-gray-700"
                >
                  Require Confirmation
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormTextInput
                label="Exit Data"
                name="ivr_menu_exit_data"
                value={formData.ivr_menu_exit_data}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_exit_data: e.target.value,
                  })
                }
                placeholder="Message to play before exit"
                errors={errors}
              />
              <FormTextInput
                label="Ring Back"
                name="ivr_menu_ring_back"
                value={formData.ivr_menu_ring_back}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_ring_back: e.target.value,
                  })
                }
                placeholder="Enter ring back"
                errors={errors}
              />
              <FormTextInput
                label="Caller ID Prefix"
                name="ivr_menu_cid_prefix"
                value={formData.ivr_menu_cid_prefix}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_cid_prefix: e.target.value,
                  })
                }
                placeholder="Enter caller ID prefix"
                errors={errors}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormTextArea
                name="ivr_menu_description"
                label="Description"
                value={formData.ivr_menu_description || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ivr_menu_description: e.target.value,
                  })
                }
                placeholder="Enter description"
                errors={errors}
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
