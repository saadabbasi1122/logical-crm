import React, { useEffect, useState, useRef, useCallback } from "react";
import api from "../../../lib/api";
import { Toaster, toast } from "react-hot-toast";
import { BadgeCheck, Edit, Plus, UserPlus, ExternalLink } from "lucide-react";
import dayjs from "dayjs";
import Modal from "../../../components/ui/Modal";
import * as Yup from "yup";
import exportReport from "../../../components/exportReport";
import FormSelectInput from "../../../components/ui/FormSelectInput";
import FormTextInput from "../../../components/ui/FormTextInput";
import FormTextArea from "../../../components/ui/FormTextArea";
import AssignAgentsModal from "./AssignAgentsModal";
import { handleApiError } from "../../../utils/errorFormatter";
import MUIDataTable from "../../../components/DataTable/muigrid";
import PageHeader from "../../../components/PageHeader";

export default function CcQueue() {
  // State declarations at the top of the component
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [agentsDrd, setAgentsDrd] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [totalRows, setTotalRows] = useState(null);
  const [isAssignAgentsModalOpen, setIsAssignAgentsModalOpen] = useState(false);
  const [currentQueue, setCurrentQueue] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });

  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showNewModal, setshowNewModal] = useState(false);
  const queueStrategies = [
    { key: "ring-all", label: "Ring All" },
    { key: "longest-idle-agent", label: "Longest Idle Agent" },
    { key: "round-robin", label: "Round Robin" },
    { key: "top-down", label: "Top Down" },
    { key: "agent-with-least-talk-time", label: "Agent With Least Talk Time" },
    { key: "agent-with-fewest-calls", label: "Agent With Fewest Calls" },
    {
      key: "sequentially-by-agent-order",
      label: "Sequentially By Agent Order",
    },
    {
      key: "sequentially-by-next-agent-order",
      label: "Sequentially By Next Agent Order",
    },
    { key: "random", label: "Random" },
  ];
  const [modalType, setModalType] = useState("");
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    queue_name: "",
    queue_extension: "",
    queue_greeting: "",
    queue_strategy: "",
    queue_moh_sound: "",
    queue_record_template: "",
    queue_time_base_score: "",
    queue_time_base_score_sec: 0,
    queue_max_wait_time: 0,
    queue_max_wait_time_with_no_agent: 0,
    queue_max_wait_time_with_no_agent_time_reached: "30",
    queue_timeout_action: "",
    queue_tier_rules_apply: "true",
    queue_tier_rule_wait_second: 300,
    queue_tier_rule_wait_multiply_level: "true",
    queue_tier_rule_no_agent_no_wait: "true",
    queue_discard_abandoned_after: null,
    queue_abandoned_resume_allowed: "false",
    queue_cid_prefix: "",
    queue_announce_sound: "",
    queue_announce_frequency: 0,
    queue_cc_exit_keys: "",
    queue_description: "",
  });

  const cancelButtonRef = useRef(null);

  const fetchData = useCallback(async (filter) => {
    setLoading(true);
    try {
      const response = await api.get("call_center/cc_queue", {
        params: {
          per_page: filter?.perPage || paginationModel.pageSize,
          page: filter?.page || paginationModel.page,
        },
      });

      if (response.status === 200 || response.status === 201) {
        setTotalRows(response?.data?.data?.data?.pagination || 0);
        setRecords(response?.data?.data?.data?.data || []);
      } else {
        setRecords([]);
        toast.error("Failed to fetch call queue");
      }
    } catch (error) {
      console.error("Error fetching call queue:", error);
      setRecords([]);
      toast.error(
        error?.response?.data?.message || "Failed to fetch call queue"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const validationSchema = () =>
    Yup.object().shape({
      queue_name: Yup.string().required("Queue name is required"),
      queue_extension: Yup.string().required("Queue extension is required"),
      queue_record_template: Yup.string().required(
        "Queue record template is required"
      ),

      queue_time_base_score_sec: Yup.number()
        .typeError("Queue time base score sec must be a number")
        .required("Queue time base score sec is required")
        .integer("Must be an integer")
        .min(0, "Must be 0 or greater"),

      queue_greeting: Yup.string(),
      queue_strategy: Yup.string().required("Queue strategy is required"),
      queue_moh_sound: Yup.string(),
      queue_time_base_score: Yup.string().required(
        "Queue time base score is required"
      ),

      queue_max_wait_time: Yup.number()
        .typeError("Max wait time must be a number")
        .integer("Must be an integer")
        .min(0, "Must be 0 or greater"),

      queue_max_wait_time_with_no_agent: Yup.number()
        .typeError("Max wait time with no agent must be a number")
        .integer("Must be an integer")
        .min(0, "Must be 0 or greater"),

      queue_max_wait_time_with_no_agent_time_reached: Yup.string(),

      queue_timeout_action: Yup.string().required(
        "Queue timeout action is required"
      ),

      queue_tier_rules_apply: Yup.boolean(),

      queue_tier_rule_wait_second: Yup.number()
        .typeError("Tier rule wait second must be a number")
        .integer("Must be an integer")
        .min(0, "Must be 0 or greater"),

      queue_tier_rule_wait_multiply_level: Yup.boolean(),
      queue_tier_rule_no_agent_no_wait: Yup.boolean(),

      queue_discard_abandoned_after: Yup.number()
        .typeError("Discard abandoned after must be a number")
        .integer("Must be an integer")
        .min(0, "Must be 0 or greater"),

      queue_abandoned_resume_allowed: Yup.boolean(),

      queue_cid_prefix: Yup.string()
        .nullable()
        .required("Queue CID prefix is required"),

      queue_announce_sound: Yup.string()
        .nullable()
        .required("Queue announce sound is required"),

      queue_announce_frequency: Yup.number()
        .typeError("Announce Frequency must be a number")
        .required("Announce frequency is required")
        .integer("Must be an integer")
        .min(0, "Must be 0 or greater"),

      queue_cc_exit_keys: Yup.string()
        .nullable()
        .required("Queue CC exit keys is required"),

      queue_description: Yup.string()
        .nullable()
        .required("Queue description is required"),
    });

  const getAgentList = async () => {
    try {
      const response = await api.get(`/call_center/cc_queue/agents/list`);
      if (response.status === 200 || response.status === 201) {
        setAgentsDrd(response?.data?.data?.data?.data);
      } else {
        setAgentsDrd([]);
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
    getAgentList();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      // Validate form data against schema
      await validationSchema().validate(formData, {
        abortEarly: false,
      });

      // Prepare payload with the new field names
      const payload = { ...formData };

      const response = await api.post("call_center/cc_queue", payload);
      if (response.status === 200 || response.status === 201) {
        toast.success("Call center queue created successfully");
        closeNewModal();
        resetForm();
        refreshListing();
      } else {
        toast.error("Failed to create Call Center Queue");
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
        handleApiError(err, setErrors, "Failed to create Call Center Queue");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const refreshListing = () => {
    // Add a small delay to ensure server has processed the change
    setTimeout(() => {
      fetchData();
    }, 300);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      // Validate form data against schema
      await validationSchema().validate(formData, {
        abortEarly: false,
      });

      // Prepare payload with the new field names
      const payload = { ...formData };

      const response = await api.put(
        `call_center/cc_queue/${editingRecord?.call_center_queue_uuid}`,
        payload
      );

      if (response.status === 200 || response.status === 201) {
        toast.success("Call center queue updated successfully");
        closeUpdateModal();
        resetForm();
        fetchData();
      } else {
        toast.error("Failed to update Call Center Queue");
      }
    } catch (error) {
      if (error.name === "ValidationError") {
        const yupErrors = {};
        error.inner.forEach((err) => {
          yupErrors[err.path] = err.message;
        });
        setErrors(yupErrors);
      } else {
        handleApiError(error, setErrors, "Failed to update Call Center Queue");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      queue_name: "",
      queue_extension: "",
      queue_greeting: "",
      queue_strategy: "",
      queue_moh_sound: "",
      queue_record_template: "",
      queue_time_base_score: "",
      queue_time_base_score_sec: 0,
      queue_max_wait_time: 0,
      queue_max_wait_time_with_no_agent: 0,
      queue_max_wait_time_with_no_agent_time_reached: "30",
      queue_timeout_action: "",
      queue_tier_rules_apply: "true",
      queue_tier_rule_wait_second: 300,
      queue_tier_rule_wait_multiply_level: "true",
      queue_tier_rule_no_agent_no_wait: "true",
      queue_discard_abandoned_after: 60,
      queue_abandoned_resume_allowed: "false",
      queue_cid_prefix: "",
      queue_announce_sound: "",
      queue_announce_frequency: 0,
      queue_cc_exit_keys: "",
      queue_description: "",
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

    try {
      setLoading(true);
      const response = await api.get(
        `call_center/cc_queue/${record?.call_center_queue_uuid}`
      );
      if (response.status === 200 || response.status === 201) {
        const queueData = response?.data?.data?.data;
        // Set the editing record
        setEditingRecord(queueData);

        // Now set the rest of the form data
        setFormData((prev) => ({
          ...prev,
          queue_name: queueData?.queue_name,
          queue_extension: queueData?.queue_extension,
          queue_greeting: queueData?.queue_greeting,
          queue_strategy: queueData?.queue_strategy,
          queue_moh_sound: queueData?.queue_moh_sound,
          queue_record_template: queueData?.queue_record_template,
          queue_time_base_score: queueData?.queue_time_base_score,
          queue_time_base_score_sec: queueData?.queue_time_base_score_sec,
          queue_max_wait_time: queueData?.queue_max_wait_time,
          queue_max_wait_time_with_no_agent:
            queueData?.queue_max_wait_time_with_no_agent,
          queue_max_wait_time_with_no_agent_time_reached:
            queueData?.queue_max_wait_time_with_no_agent_time_reached,
          queue_tier_rules_apply: queueData?.queue_tier_rules_apply,
          queue_tier_rule_wait_second: queueData?.queue_tier_rule_wait_second,
          queue_tier_rule_no_agent_no_wait:
            queueData?.queue_tier_rule_no_agent_no_wait,
          queue_tier_rule_wait_multiply_level:
            queueData?.queue_tier_rule_wait_multiply_level,
          queue_timeout_action: queueData?.queue_timeout_action,
          queue_discard_abandoned_after:
            queueData?.queue_discard_abandoned_after,
          queue_abandoned_resume_allowed:
            queueData?.queue_abandoned_resume_allowed,
          queue_cid_prefix: queueData?.queue_cid_prefix,
          queue_announce_sound: queueData?.queue_announce_sound,
          queue_announce_frequency: queueData?.queue_announce_frequency,
          queue_cc_exit_keys: queueData?.queue_cc_exit_keys,
          queue_description: queueData?.queue_description,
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
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    resetForm();
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
  };

  const renderActions = (queueId) => {
    return (
      <div className="flex items-center justify-start gap-2 mt-2">
        <button
          onClick={() => openUpdateModal(queueId)}
          className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
          title="Edit Queue"
        >
          <Edit className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const openAssignAgentsModal = (queue) => {
    if (!queue?.call_center_queue_uuid) return;
    setCurrentQueue(queue);
    setIsAssignAgentsModalOpen(true);
  };

  const closeAssignAgentsModal = () => {
    setIsAssignAgentsModalOpen(false);
    setCurrentQueue(null);
  };

  const AssignAgents = ({ user }) => {
    return (
      <div className="flex justify-center mt-1">
        <button
          onClick={(e) => {
            e.stopPropagation();
            openAssignAgentsModal(user);
          }}
          className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors px-3 py-1.5 rounded-md hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-dashed border-blue-200 dark:border-blue-800/50 text-sm font-medium cursor-pointer"
          title="Assign / Unassign Agents"
        >
          <UserPlus className="w-4 h-4" />
          Agents
        </button>
      </div>
    );
  };

  const OpenRealTimeReport = ({ record }) => {
    const handleOpenReport = (e) => {
      e.stopPropagation();

      const queueId = record?.call_center_queue_uuid;
      if (!queueId) return;

      const url = `/call_center/reports/real_time?cc_queue_id=${queueId}`;
      window.open(url, "_blank");
    };

    return (
      <div className="flex justify-center mt-1">
        <button
          onClick={handleOpenReport}
          className="inline-flex items-center gap-1.5 text-primary hover:text-primary/80 dark:text-primary/80 dark:hover:text-blue-300 transition-colors px-3 py-1.5 rounded-md hover:bg-blue-50 dark:hover:bg-blue-900/20 text-sm font-medium cursor-pointer"
          title="Click here to view real-time reports"
        >
          <ExternalLink className="w-5 h-5" />
        </button>
      </div>
    );
  };

  const customExportData = () => {
    if (!Array.isArray(records)) return [];

    const headers = [
      "Sr#",
      "Queue Name",
      "Queue Ext.",
      "Queue Strategy",
      "Queue Context",
      "Created At",
    ];

    const dataToExport = records.map((record, index) => ({
      serial: index + 1,
      queue_name: record?.queue_name || "N/A",
      queue_extension: record?.queue_extension || "N/A",
      strategy:
        queueStrategies?.find((i) => i.key === record?.strategy)?.label ||
        "N/A",
      queue_context: record?.queue_context || "N/A",
      insert_date: record?.insert_date
        ? dayjs(record?.insert_date).format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `CcQueue_${dayjs().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Call Center Queue Report");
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
      headerName: "Queue Name",
      field: "queue_name",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Queue Ext.",
      field: "queue_extension",
      width: 100,
      pinnable: true,
    },
    {
      headerName: "Queue Strategy",
      field: "strategy",
      flex: 1,
      pinnable: true,
      minWidth: 100,
      renderCell: (params) => {
        return (
          queueStrategies?.find((i) => i.key === params.row.strategy)?.label ||
          "N/A"
        );
      },
    },
    {
      headerName: "Assign Agents",
      field: "assign_agents",
      flex: 1,
      pinnable: true,
      filterable: false,
      renderCell: (params) => {
        return <AssignAgents user={params?.row?.records} />;
      },
    },
    {
      headerName: "Queue Context",
      field: "queue_context",
      flex: 1,
      pinnable: true,
    },
    {
      headerName: "Real Time Report",
      field: "real_time_report",
      flex: 1,
      pinnable: true,
      filterable: false,
      renderCell: (params) => {
        return <OpenRealTimeReport record={params?.row?.records} />;
      },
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
    fetchData({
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
            <BadgeCheck className="w-6 h-6" /> Call Center Queue
          </span>
        }
        handleRefresh={fetchData}
        exportButton={{ enabled: true, onClick: customExportData }}
      />
      <div className="bg-white my-3 border border-gray-200 dark:border-gray-700 rounded">
        <MUIDataTable
          columnDefs={columnDefs}
          items={listings?.map((record, index) => {
            let counter = index + 1;
            const {
              queue_name,
              queue_extension,
              strategy,
              queue_context,
              insert_date,
            } = record;
            return {
              records: record,
              counter,
              queue_name: queue_name || "N/A",
              queue_extension: queue_extension || "N/A",
              strategy: strategy,
              queue_context: queue_context || "N/A",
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
            modalType === "edit" ? "Update CC Queue" : "Create New CC Queue"
          }
          className="max-w-6xl"
          title={
            modalType === "edit" ? (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Edit CC Queue
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Create New CC Queue
              </span>
            )
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-3 space-y-6">
              <div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormTextInput
                    name="queue_name"
                    label="Queue Name"
                    required
                    errors={errors}
                    value={formData.queue_name || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, queue_name: e.target.value })
                    }
                    placeholder="Enter Queue Name"
                    type="text"
                  />
                  <FormTextInput
                    name="queue_extension"
                    label="Queue Extension"
                    required
                    errors={errors}
                    value={formData.queue_extension || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_extension: e.target.value,
                      })
                    }
                    placeholder="Enter Queue Extension"
                  />
                  <FormTextInput
                    name="queue_greeting"
                    label="Queue Greeting"
                    errors={errors}
                    value={formData.queue_greeting || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_greeting: e.target.value,
                      })
                    }
                    placeholder="Enter Queue Greeting"
                  />
                </div>
              </div>

              <div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormSelectInput
                    name="queue_strategy"
                    label="Queue Strategy"
                    options={queueStrategies}
                    valueProp="key"
                    labelProp="label"
                    value={formData.queue_strategy}
                    onChange={(val) => {
                      setFormData({
                        ...formData,
                        queue_strategy: val,
                      });
                    }}
                    defaultOption="Select Strategy"
                    required={true}
                    errors={errors}
                  />
                  <FormTextInput
                    name="queue_moh_sound"
                    label="Music On Hold Sound"
                    errors={errors}
                    value={formData.queue_moh_sound || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_moh_sound: e.target.value,
                      })
                    }
                    placeholder="Enter Music On Hold Sound"
                  />

                  <FormTextInput
                    name="queue_record_template"
                    label="Record Template"
                    required
                    errors={errors}
                    value={formData.queue_record_template || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_record_template: e.target.value,
                      })
                    }
                    placeholder="Enter Record Template"
                  />

                  <FormSelectInput
                    name="queue_time_base_score"
                    label="Time Base Score"
                    options={[
                      { key: "system", label: "System" },
                      { key: "queue", label: "Queue" },
                      { key: "member", label: "Member" },
                    ]}
                    valueProp="key"
                    required
                    labelProp="label"
                    value={formData.queue_time_base_score}
                    onChange={(val) => {
                      setFormData({
                        ...formData,
                        queue_time_base_score: val,
                      });
                    }}
                    defaultOption="Select Time Base Score"
                    errors={errors}
                  />

                  <FormTextInput
                    name="queue_time_base_score_sec"
                    label="Time Base Score Seconds"
                    type="number"
                    min="0"
                    errors={errors}
                    value={formData.queue_time_base_score_sec}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_time_base_score_sec: parseInt(e.target.value),
                      })
                    }
                    placeholder="Enter Time Base Score Seconds"
                  />

                  <FormTextInput
                    name="queue_max_wait_time"
                    label="Max Wait Time (seconds)"
                    type="number"
                    min="0"
                    errors={errors}
                    value={formData.queue_max_wait_time}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_max_wait_time: parseInt(e.target.value),
                      })
                    }
                    placeholder="Enter Max Wait Time"
                  />

                  <FormTextInput
                    name="queue_max_wait_time_with_no_agent"
                    label="Max Wait Time With No Agent (seconds)"
                    type="number"
                    min="0"
                    errors={errors}
                    value={formData.queue_max_wait_time_with_no_agent}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_max_wait_time_with_no_agent: parseInt(
                          e.target.value
                        ),
                      })
                    }
                    placeholder="Enter Max Wait Time With No Agent"
                  />

                  <FormSelectInput
                    name="queue_max_wait_time_with_no_agent_time_reached"
                    label="Max Wait Time With No Agent Time Reached (minutes)"
                    options={[
                      { key: "5", label: "5 minutes" },
                      { key: "10", label: "10 minutes" },
                      { key: "15", label: "15 minutes" },
                      { key: "20", label: "20 minutes" },
                      { key: "25", label: "25 minutes" },
                      { key: "30", label: "30 minutes" },
                    ]}
                    valueProp="key"
                    labelProp="label"
                    value={
                      formData.queue_max_wait_time_with_no_agent_time_reached ||
                      "30"
                    }
                    onChange={(val) => {
                      setFormData({
                        ...formData,
                        queue_max_wait_time_with_no_agent_time_reached: val,
                      });
                    }}
                    defaultOption="Select Time"
                    errors={errors}
                  />

                  <FormSelectInput
                    name="queue_timeout_action"
                    label="Timeout Action"
                    options={[
                      { key: "hangup", label: "Hangup" },
                      { key: "voicemail", label: "Voicemail" },
                      { key: "transfer", label: "Transfer" },
                      { key: "directory", label: "Directory" },
                      {
                        key: "voicemail,transfer:1000",
                        label: "Voicemail then Transfer",
                      },
                      {
                        key: "voicemail,directory:1000",
                        label: "Voicemail then Directory",
                      },
                      { key: "transfer:1000", label: "Transfer with Timeout" },
                      {
                        key: "directory:1000",
                        label: "Directory with Timeout",
                      },
                    ]}
                    valueProp="key"
                    labelProp="label"
                    value={formData.queue_timeout_action}
                    onChange={(val) => {
                      setFormData({
                        ...formData,
                        queue_timeout_action: val,
                      });
                    }}
                    defaultOption="Select Timeout Action"
                    required={true}
                    errors={errors}
                  />

                  <div className="col-span-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Tier Rules Apply
                    </label>
                    <div className="flex items-center space-x-4">
                      <label className="inline-flex items-center">
                        <input
                          type="radio"
                          className="form-radio text-primary"
                          name="queue_tier_rules_apply"
                          checked={formData.queue_tier_rules_apply === "true"}
                          onChange={() =>
                            setFormData({
                              ...formData,
                              queue_tier_rules_apply: "true",
                            })
                          }
                        />
                        <span className="ml-2">Yes</span>
                      </label>
                      <label className="inline-flex items-center">
                        <input
                          type="radio"
                          className="form-radio text-primary"
                          name="queue_tier_rules_apply"
                          checked={formData.queue_tier_rules_apply === "false"}
                          onChange={() =>
                            setFormData({
                              ...formData,
                              queue_tier_rules_apply: "false",
                            })
                          }
                        />
                        <span className="ml-2">No</span>
                      </label>
                    </div>
                  </div>

                  <FormTextInput
                    name="queue_tier_rule_wait_second"
                    label="Tier Rule Wait Second"
                    type="number"
                    errors={errors}
                    value={formData.queue_tier_rule_wait_second}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_tier_rule_wait_second: parseInt(e.target.value),
                      })
                    }
                    placeholder="Enter Tier Rule Wait Second"
                  />

                  <div className="col-span-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Wait Multiply Level
                    </label>
                    <div className="flex items-center space-x-4">
                      <label className="inline-flex items-center">
                        <input
                          type="radio"
                          className="form-radio text-primary"
                          name="queue_tier_rule_wait_multiply_level"
                          checked={
                            formData.queue_tier_rule_wait_multiply_level ===
                            "true"
                          }
                          onChange={() =>
                            setFormData({
                              ...formData,
                              queue_tier_rule_wait_multiply_level: "true",
                            })
                          }
                        />
                        <span className="ml-2">Yes</span>
                      </label>
                      <label className="inline-flex items-center">
                        <input
                          type="radio"
                          className="form-radio text-primary"
                          name="queue_tier_rule_wait_multiply_level"
                          checked={
                            formData.queue_tier_rule_wait_multiply_level ===
                            "false"
                          }
                          onChange={() =>
                            setFormData({
                              ...formData,
                              queue_tier_rule_wait_multiply_level: "false",
                            })
                          }
                        />
                        <span className="ml-2">No</span>
                      </label>
                    </div>
                  </div>

                  <div className="col-span-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      No Agent No Wait
                    </label>
                    <div className="flex items-center space-x-4">
                      <label className="inline-flex items-center">
                        <input
                          type="radio"
                          className="form-radio text-primary"
                          name="queue_tier_rule_no_agent_no_wait"
                          checked={
                            formData.queue_tier_rule_no_agent_no_wait === "true"
                          }
                          onChange={() =>
                            setFormData({
                              ...formData,
                              queue_tier_rule_no_agent_no_wait: "true",
                            })
                          }
                        />
                        <span className="ml-2">Yes</span>
                      </label>
                      <label className="inline-flex items-center">
                        <input
                          type="radio"
                          className="form-radio text-primary"
                          name="queue_tier_rule_no_agent_no_wait"
                          checked={
                            formData.queue_tier_rule_no_agent_no_wait ===
                            "false"
                          }
                          onChange={() =>
                            setFormData({
                              ...formData,
                              queue_tier_rule_no_agent_no_wait: "false",
                            })
                          }
                        />
                        <span className="ml-2">No</span>
                      </label>
                    </div>
                  </div>

                  <FormTextInput
                    name="queue_discard_abandoned_after"
                    label="Discard Abandoned After (seconds)"
                    type="number"
                    errors={errors}
                    value={formData.queue_discard_abandoned_after}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_discard_abandoned_after: parseInt(e.target.value),
                      })
                    }
                    placeholder="Enter Discard Abandoned After"
                  />

                  <div className="col-span-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Resume Allowed
                    </label>
                    <div className="flex items-center space-x-4">
                      <label className="inline-flex items-center">
                        <input
                          type="radio"
                          className="form-radio text-primary"
                          name="queue_abandoned_resume_allowed"
                          checked={
                            formData.queue_abandoned_resume_allowed === "true"
                          }
                          onChange={() =>
                            setFormData({
                              ...formData,
                              queue_abandoned_resume_allowed: "true",
                            })
                          }
                        />
                        <span className="ml-2">Yes</span>
                      </label>
                      <label className="inline-flex items-center">
                        <input
                          type="radio"
                          className="form-radio text-primary"
                          name="queue_abandoned_resume_allowed"
                          checked={
                            formData.queue_abandoned_resume_allowed === "false"
                          }
                          onChange={() =>
                            setFormData({
                              ...formData,
                              queue_abandoned_resume_allowed: "false",
                            })
                          }
                        />
                        <span className="ml-2">No</span>
                      </label>
                    </div>
                  </div>

                  <FormTextInput
                    name="queue_cid_prefix"
                    label="Caller ID Prefix"
                    errors={errors}
                    required
                    value={formData.queue_cid_prefix || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_cid_prefix: e.target.value,
                      })
                    }
                    placeholder="Enter Caller ID Prefix"
                  />

                  <FormTextInput
                    name="queue_announce_sound"
                    label="Announce Sound"
                    required
                    errors={errors}
                    value={formData.queue_announce_sound || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_announce_sound: e.target.value,
                      })
                    }
                    placeholder="Enter Announce Sound"
                  />

                  <FormTextInput
                    name="queue_announce_frequency"
                    label="Announce Frequency"
                    required
                    type="number"
                    min="0"
                    errors={errors}
                    value={formData.queue_announce_frequency}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_announce_frequency: parseInt(e.target.value),
                      })
                    }
                    placeholder="Enter Announce Frequency"
                  />

                  <FormTextInput
                    name="queue_cc_exit_keys"
                    label="Exit Keys"
                    errors={errors}
                    value={formData.queue_cc_exit_keys}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_cc_exit_keys: e.target.value,
                      })
                    }
                    placeholder="Enter Exit Keys"
                  />
                  <FormTextArea
                    name="queue_description"
                    label="Description"
                    errors={errors}
                    value={formData.queue_description || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        queue_description: e.target.value,
                      })
                    }
                    placeholder="Enter Queue Description"
                  />
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}
      {currentQueue && (
        <AssignAgentsModal
          isOpen={isAssignAgentsModalOpen}
          onClose={closeAssignAgentsModal}
          agentsDrd={agentsDrd}
          queueName={currentQueue.call_center_queue_name}
          cancelButtonRef={cancelButtonRef}
          isLoading={isSubmitting}
          modalType="assign"
          saveButtonText="Save Agents"
          currentQueue={currentQueue}
          setLoading={setLoading}
          loading={loading}
        />
      )}
    </div>
  );
}
