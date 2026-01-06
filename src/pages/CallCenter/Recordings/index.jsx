import React, { useEffect, useState, useRef } from "react";
import api from "../../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import Modal from "../../../components/ui/Modal";
import FormTextArea from "../../../components/ui/FormTextArea";
import { BadgeCheck, Edit, Trash, Plus } from "lucide-react";
import "react-phone-number-input/style.css";
import dayjs from "dayjs";
import * as Yup from "yup";
import FormTextInput from "../../../components/ui/FormTextInput";
import exportReport from "../../../components/exportReport";
import MUIDataTable from "../../../components/DataTable/muigrid";
import PageHeader from "../../../components/PageHeader";

export default function Recordings() {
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

  // Modal states
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showNewModal, setshowNewModal] = useState(false);

  const [modalType, setModalType] = useState("");
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    file: null,
    name: "",
    description: "",
    recording_pin: "",
    recording_pin_required: false,
    did_action_key: "",
  });

  const cancelButtonRef = useRef(null);
  const getListing = async () => {
    setLoading(true);
    try {
      const response = await api.get("call_center/recordings");
      if (response.status === 200 || response.status === 201) {
        setTotalRows(response?.data?.data?.data?.pagination || 0);
        setRecords(response?.data?.data?.data?.data);
      } else {
        setRecords([]);
        toast.error("Failed to fetch Recordings");
      }
    } catch (err) {
      console.error("Error fetching Recordings:", err);
      toast.error(err?.response?.data?.message || "Failed to fetch Recordings");
    } finally {
      setLoading(false);
    }
  };

  // Helper function to refresh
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

  const validationSchema = Yup.object().shape({
    name: Yup.string()
      .required("Recording name is required")
      .max(100, "Name must be at most 100 characters"),
    description: Yup.string().max(
      500,
      "Description must be at most 500 characters"
    ),
    recording_pin: Yup.string().when("recording_pin_required", {
      is: true,
      then: (schema) =>
        schema
          .required("Recording PIN is required when enabled")
          .matches(/^\d+$/, "PIN must contain only digits")
          .min(4, "PIN must be at least 4 digits")
          .max(10, "PIN must be at most 10 digits"),
      otherwise: (schema) => schema.notRequired(),
    }),
    file: Yup.mixed()
      .required("Audio file is required")
      .test(
        "fileFormat",
        "Unsupported file format. Only MP3 and WAV files are allowed.",
        (value) => {
          if (!value) return false;
          const supportedFormats = ["audio/mp3", "audio/mpeg", "audio/wav"];
          return supportedFormats.includes(value.type);
        }
      )
      .test(
        "fileSize",
        "File size is too large. Maximum size is 5MB.",
        (value) => {
          if (!value) return false;
          return value.size <= 5 * 1024 * 1024; // 5MB
        }
      ),
    recording_pin_required: Yup.boolean(),
  });

  // Handle file input change
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData((prev) => ({
        ...prev,
        file: file,
      }));
    }
  };

  // Create Recording
  const handleCreate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      // Validate form data
      await validationSchema.validate(formData, {
        abortEarly: false,
      });
      // Prepare form data for file upload
      const formDataToSend = new FormData();
      formDataToSend.append("name", formData.name);
      formDataToSend.append("description", formData.description || "");
      formDataToSend.append(
        "recording_pin_required",
        formData.recording_pin_required
      );

      if (formData.recording_pin_required && formData.recording_pin) {
        formDataToSend.append("recording_pin", formData.recording_pin);
      }

      if (formData.file) {
        formDataToSend.append("file", formData.file);
      }
      const response = await api.post(
        "call_center/upload_recordings",
        formDataToSend,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (response.status === 200 || response.status === 201) {
        toast.success("Recording created successfully");
        closeNewModal();
        resetForm();
        refreshListing();
      } else {
        throw new Error("Failed to create recording");
      }
    } catch (err) {
      if (err.name === "ValidationError") {
        const yupErrors = Object.fromEntries(
          err.inner.map(({ path, message }) => [path, message])
        );
        setErrors(yupErrors);
      } else {
        const apiErrors = err.response?.data;

        if (apiErrors?.status === "error" && apiErrors.errors) {
          const message = apiErrors.errors.join(", ");
          setErrors({ general: message });
          apiErrors.errors.forEach(toast.error);
        } else {
          const message = apiErrors?.message || "Failed to create recording";
          setErrors({ general: message });
          toast.error(message);
        }
      }
    }
    setIsSubmitting(false);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      file: null,
      name: "",
      description: "",
      recording_pin: "",
      recording_pin_required: false,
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

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    resetForm();
  };

  const closeDeleteModal = () => {
    setEditingRecord(null);
    setShowDeleteModal(false);
  };

  const renderActions = (record) => {
    return (
      <div className="flex items-center justify-start gap-2 mt-2">
        <button
          onClick={() => openDeleteModal(record)}
          className="p-1.5 cursor-pointer text-red-600 hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
          title="Delete CC Recording"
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
      "Name",
      "Description",
      "Filename",
      "Recording URL",
      "Domain",
    ];

    const dataToExport = records.map((record, index) => ({
      serial: index + 1,
      name: record?.name || "N/A",
      description: record?.description || "N/A",
      filename: record?.filename || "N/A",
      recording_url: record?.url ? record?.url : "No recording",
      domain: record?.domain?.name || "N/A",
    }));

    const fileName = `CallCenterRecordings_${dayjs().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Call Center Recordings");
  };

  const handleDeleteRecording = async (e) => {
    e.preventDefault();
    if (!editingRecord || !editingRecord.id) return;

    setIsSubmitting(true);
    try {
      const response = await api.delete(
        `call_center/recordings/${editingRecord.id}`
      );

      if (response?.data?._id) {
        toast.success("Recording deleted successfully");
        closeDeleteModal();
        getListing();
      } else if (
        response?.data?.message?.includes("successfully") ||
        (typeof response?.data === "object" &&
          Object.keys(response?.data).length === 0)
      ) {
        toast.success(
          response?.data?.message || `Recording deleted successfully`
        );
        closeDeleteModal();
        getListing();
      } else {
        toast.error(response?.data?.message || "Failed to delete Recording");
      }
    } catch (err) {
      console.error("Error deleting Recording:", err);

      if (err.response?.data?.error) {
        toast.error(err.response.data.error);
      } else if (err.response?.data?.message) {
        toast.error(err.response.data.message || "Failed to delete Recording");
      } else {
        toast.error("Failed to delete Recording");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const [currentlyPlayingAudio, setCurrentlyPlayingAudio] = useState(null);
  const handlePlay = async (audio_filename) => {
    const audioElement = document.getElementById(audio_filename);
    if (audioElement) {
      if (currentlyPlayingAudio && currentlyPlayingAudio !== audioElement) {
        currentlyPlayingAudio.pause();
      }
      audioElement.play();
      setCurrentlyPlayingAudio(audioElement);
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
      minWidth: 80,
      filterable: false,
    },
    {
      headerName: "Name",
      field: "name",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Description",
      field: "description",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Filename",
      field: "filename",
      flex: 1,
      pinnable: true,
      minWidth: 200,
    },
    {
      headerName: "Recording URL",
      field: "url",
      flex: 1,
      filterable: true,
      minWidth: 260,
      renderCell: (params) =>
        params?.row?.records?.url ? (
          <audio
            id={params?.row?.records?.filename}
            controls
            className="h-10 w-[250px] relative mt-1"
            onPlay={() => handlePlay(params?.row?.records?.filename)}
          >
            {params?.row?.records?.url && (
              <source src={params?.row?.records?.url} type="audio/wav" />
            )}
          </audio>
        ) : (
          "No recording"
        ),
    },
    {
      headerName: "Domain",
      field: "domain",
      flex: 1,
      pinnable: true,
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
            <BadgeCheck className="w-6 h-6" /> Call Center Recordings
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
            const { name, description, filename, url, domain, _links } = record;
            return {
              records: record,
              counter,
              name,
              description,
              filename,
              url,
              domain: domain?.name,
              _links,
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={totalRows?.total}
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
          handleModalSubmit={handleCreate}
          isLoading={isSubmitting}
          modalType={modalType === "edit" ? "edit" : "create"}
          saveButtonText={
            modalType === "edit" ? "Update CC Recording" : "Create CC Recording"
          }
          className="max-w-4xl"
          title={
            modalType === "edit" ? (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Edit CC Recording
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Create New CC Recording
              </span>
            )
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          {modalType === "edit" && editingRecord?.name && (
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
              Editing: {editingRecord.name}
            </p>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormTextInput
                    name="name"
                    label="Name"
                    required
                    errors={errors}
                    value={formData.name || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="Enter Name"
                    type="text"
                  />
                  <FormTextInput
                    name="recording_pin"
                    label="Recording Pin"
                    errors={errors}
                    value={formData.recording_pin || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        recording_pin: e.target.value,
                      })
                    }
                    placeholder="Enter Recording Pin"
                  />

                  {/* File Upload Input */}
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Audio File <span className="text-red-500">*</span>
                    </label>
                    <div className="mt-1 flex items-center">
                      <label
                        htmlFor="file-upload"
                        className="cursor-pointer bg-white py-2 px-3 border border-gray-300 rounded-md shadow-sm text-sm leading-4 font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                      >
                        Choose File
                        <input
                          id="file-upload"
                          name="file-upload"
                          type="file"
                          className="sr-only"
                          accept=".mp3,.wav,audio/mp3,audio/wav,audio/mpeg"
                          onChange={handleFileChange}
                        />
                      </label>
                      <span className="ml-3 text-sm text-gray-500">
                        {formData.file ? formData.file.name : "No file chosen"}
                      </span>
                    </div>
                    {errors.file && (
                      <p className="mt-1 text-sm text-red-600">{errors.file}</p>
                    )}
                    <p className="mt-1 text-xs text-gray-500">
                      Supported formats: MP3, WAV. Max file size: 5MB
                    </p>
                  </div>

                  {/* Preview of selected file (for edit mode) */}
                  {modalType === "edit" &&
                    editingRecord?.url &&
                    !formData.file && (
                      <div className="col-span-2">
                        <p className="text-sm font-medium text-gray-700 mb-1">
                          Current Recording:
                        </p>
                        <audio
                          controls
                          className="h-10 w-full max-w-md"
                          src={editingRecord.url}
                        >
                          Your browser does not support the audio element.
                        </audio>
                      </div>
                    )}

                  <FormTextArea
                    name="description"
                    label="Description"
                    value={formData.description || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        description: e.target.value,
                      })
                    }
                    placeholder="Enter description"
                    errors={errors}
                  />
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="recording_pin_required"
                      checked={formData.recording_pin_required}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          recording_pin_required: e.target.checked,
                          recording_pin: e.target.checked
                            ? formData.recording_pin
                            : "",
                        })
                      }
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label
                      htmlFor="recording_pin_required"
                      className="text-sm text-gray-700"
                    >
                      Recording Pin
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}
      {showDeleteModal && editingRecord?.id && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDeleteRecording}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Recording"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the CC Recording{" "}
            <span className="font-semibold">"{editingRecord?.name}"</span>? This
            action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
