import React, { useEffect, useState, useRef } from "react";
import api from "../../lib/api";
import toast, { Toaster } from "react-hot-toast";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
import Modal from "../../components/ui/Modal";
import { IdCard, Edit, Trash, Plus } from "lucide-react";
import FormTextInput from "../../components/ui/FormTextInput";
import FormTextArea from "../../components/ui/FormTextArea";
import MUIDataTable from "../../components/DataTable/muigrid";
import * as Yup from "yup";
import exportReport from "../../components/exportReport";
import PageHeader from "../../components/PageHeader";
export default function CardType() {
  const [searchText, setSearchText] = useState("");
  const [paginationModel, setPaginationModel] = React.useState({
    pageSize: 50,
    page: 1,
  });
  const [queryOptions, setQueryOptions] = React.useState({
    groupOp: "",
    rules: [],
  });
  const [card, setCard] = useState([]);
  const [loading, setLoading] = useState(false);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCard, setSelectedCard] = useState(null);
  const [cardType, setCardType] = useState({});
  const [card_id, setCard_id] = useState(null);
  // Modal states
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showNewCardModal, setshowNewCardModal] = useState(false);

  const [modalType, setModalType] = useState("");
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    active: true,
  });

  const cancelButtonRef = useRef(null);

  // Get all industries
  const getCardType = async () => {
    setLoading(true);
    try {
      const response = await api.post("job_helpers/card_type/getAll");

      if (response.status === 200 || response.status === 201) {
        setCard(response?.data?.data);
        // Clear rate limit error on successful response
        setRateLimitError(null);
      } else {
        setCard([]);
        toast.error("Failed to fetch card types");
        setRateLimitError(null);
      }
    } catch (error) {
      console.error("Error fetching card types:", error);

      // Check for 429 status code (Too Many Requests / Rate Limiting)
      if (error?.response?.status === 429) {
        const errorMessage =
          error?.response?.data?.message ||
          "Too many requests. Please wait a moment and try again.";
        setRateLimitError(errorMessage);
        setCard([]);
        toast.error(errorMessage);
      } else {
        setCard([]);
        toast.error(
          error?.response?.data?.message || "Failed to fetch card types"
        );
        setRateLimitError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Helper function to refresh industries with a slight delay
  const refreshIndustries = () => {
    // Add a small delay to ensure server has processed the change
    setTimeout(() => {
      getCardType();
    }, 300);
  };

  useEffect(() => {
    getCardType();
  }, []);

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        return (
          <div>
            <button
              onClick={() => openUpdateModal(params.row.records)}
              className="p-1.5 text-primary cursor-pointer hover:text-white hover:bg-primary dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
              title="Edit Card Type"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => openDeleteModal(params.row.records)}
              className="p-1.5 text-red-600 cursor-pointer hover:text-white hover:bg-red-600 dark:text-red-400 dark:hover:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors duration-200"
              title="Delete Card Type"
            >
              <Trash className="w-4 h-4" />
            </button>
          </div>
        );
      },
      minWidth: 120,
      filterable: false,
    },
    // {
    //   headerName: "Status",
    //   field: "active",
    //   flex: 1,
    //   filterable: false,
    //   minWidth: 100,
    //   renderCell: (params) =>
    //     params?.row?.records?.active ? (
    //       <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
    //         Active
    //       </span>
    //     ) : (
    //       <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
    //         Inactive
    //       </span>
    //     ),
    // },
    { headerName: "Name", field: "name", flex: 1, pinnable: true },
    { headerName: "description", field: "description", flex: 1 },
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
    {
      headerName: "Updated At",
      field: "updatedAt",
      flex: 1,
      minWidth: 200,
      sortable: true,
      filterable: false,
      type: "date",
      valueGetter: (params) => new Date(params?.row?.updatedAt),
      sortComparator: (v1, v2, row1, row2) => {
        const date1 = new Date(row1.value);
        const date2 = new Date(row2.value);
        return date1 - date2;
      },
      renderCell: (params) => {
        const rawDate = params?.row?.updatedAt;
        if (rawDate) {
          return rawDate;
        }
        return "";
      },
    },
  ];

  // Delete card type
  const handleDelete = async (e) => {
    e.preventDefault();
    if (!selectedCard || !selectedCard._id) {
      toast.error("No Card Type selected");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.delete(
        `job_helpers/card_type/delete/${selectedCard._id}`
      );
      if (response?.data?.message) {
        toast.success(
          response.data.message || "Card type deleted successfully"
        );
      } else {
        toast.success("Card type deleted successfully");
      }

      closeDeleteModal();
      refreshIndustries();
    } catch (err) {
      console.error("Error deleting Card Type:", err);
      toast.error(err?.response?.data?.message || "Failed to delete Card Type");
    } finally {
      setIsSubmitting(false);
    }
  };

  const validationSchema = () =>
    Yup.object().shape({
      name: Yup.string().required("Name is required"),
      description: Yup.string().required("Description is required"),
    });

  // Create card type
  const handleCreateCardType = async (e) => {
    e.preventDefault();

    setIsSubmitting(true);
    setErrors({});

    try {
      await validationSchema().validate(formData, {
        abortEarly: false,
      });
      const response = await api.post("job_helpers/card_type/create", formData);
      if (response.status === 200 || response.status === 201) {
        toast.success("Card type created successfully");
        closeNewCardModal();
        resetForm();
        refreshIndustries();
      } else {
        toast.error("Failed to add card type");
      }
    } catch (err) {
      if (err.name === "ValidationError") {
        const yupErrors = Object.fromEntries(
          err.inner.map(({ path, message }) => [path, message])
        );
        setErrors(yupErrors);
      } else {
        const apiErrors = err.response?.data;

        // Handle error array format (like {message: "Validation failed", error: [{field: "error"}]})
        if (apiErrors?.error && Array.isArray(apiErrors.error)) {
          const fieldErrors = {};

          // Extract field-specific errors
          apiErrors.error.forEach((err) => {
            if (typeof err === "object") {
              Object.entries(err).forEach(([field, msg]) => {
                fieldErrors[field] = msg;
              });
            } else if (typeof err === "string") {
              // General error string
              if (!fieldErrors.general) {
                fieldErrors.general = err;
              }
            }
          });

          // Build error messages for toast
          const errorMessages = Object.values(fieldErrors)
            .filter((msg, index, arr) => arr.indexOf(msg) === index) // Remove duplicates
            .join(", ");

          // Show both message and error if both exist
          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!fieldErrors.general) {
              fieldErrors.general = combinedMessage;
            }
            setErrors(fieldErrors);
            toast.error(combinedMessage);
          } else {
            if (!fieldErrors.general && errorMessages) {
              fieldErrors.general = errorMessages;
            }
            setErrors(fieldErrors);
            toast.error(errorMessages);
          }
        }
        // Handle status error with errors array
        else if (apiErrors?.status === "error" && apiErrors.errors) {
          const errorMessages = apiErrors.errors.join(", ");

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            setErrors({ general: combinedMessage });
            toast.error(combinedMessage);
          } else {
            setErrors({ general: errorMessages });
            toast.error(errorMessages);
          }
        }
        // Handle error object format (like {message: "Validation failed", error: {field: "error"}})
        else if (
          apiErrors?.error &&
          typeof apiErrors.error === "object" &&
          !Array.isArray(apiErrors.error)
        ) {
          const fieldErrors = {};

          // Extract field-specific errors
          Object.entries(apiErrors.error).forEach(([field, msg]) => {
            fieldErrors[field] = msg;
          });

          // Build error messages for toast
          const errorMessages = Object.values(fieldErrors).join(", ");

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!fieldErrors.general) {
              fieldErrors.general = combinedMessage;
            }
            setErrors(fieldErrors);
            toast.error(combinedMessage);
          } else {
            if (!fieldErrors.general && errorMessages) {
              fieldErrors.general = errorMessages;
            }
            setErrors(fieldErrors);
            toast.error(errorMessages);
          }
        }
        // Handle simple message or error string
        else {
          const message =
            apiErrors?.message ||
            apiErrors?.error ||
            "Failed to create card type";
          setErrors({ general: message });

          // If both message and error exist, show both
          if (apiErrors?.message && apiErrors?.error) {
            const errorText =
              typeof apiErrors.error === "string"
                ? apiErrors.error
                : JSON.stringify(apiErrors.error);
            toast.error(`${apiErrors.message}: ${errorText}`);
          } else {
            toast.error(message);
          }
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update card type
  const handleUpdateCardType = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    try {
      await validationSchema().validate(formData, {
        abortEarly: false,
      });
      const response = await api.put(
        `job_helpers/card_type/update/${card_id}`,
        formData
      );
      if (response.status === 200 || response.status === 201) {
        toast.success("Card type updated successfully");
        closeUpdateModal();
        resetForm();
        refreshIndustries();
      } else {
        toast.error("Failed to update card type");
      }
    } catch (err) {
      if (err.name === "ValidationError") {
        const yupErrors = Object.fromEntries(
          err.inner.map(({ path, message }) => [path, message])
        );
        setErrors(yupErrors);
      } else {
        const apiErrors = err.response?.data;

        // Handle error array format (like {message: "Validation failed", error: [{field: "error"}]})
        if (apiErrors?.error && Array.isArray(apiErrors.error)) {
          const fieldErrors = {};

          // Extract field-specific errors
          apiErrors.error.forEach((err) => {
            if (typeof err === "object") {
              Object.entries(err).forEach(([field, msg]) => {
                fieldErrors[field] = msg;
              });
            } else if (typeof err === "string") {
              // General error string
              if (!fieldErrors.general) {
                fieldErrors.general = err;
              }
            }
          });

          // Build error messages for toast
          const errorMessages = Object.values(fieldErrors)
            .filter((msg, index, arr) => arr.indexOf(msg) === index) // Remove duplicates
            .join(", ");

          // Show both message and error if both exist
          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!fieldErrors.general) {
              fieldErrors.general = combinedMessage;
            }
            setErrors(fieldErrors);
            toast.error(combinedMessage);
          } else {
            if (!fieldErrors.general && errorMessages) {
              fieldErrors.general = errorMessages;
            }
            setErrors(fieldErrors);
            toast.error(errorMessages);
          }
        }
        // Handle status error with errors array
        else if (apiErrors?.status === "error" && apiErrors.errors) {
          const errorMessages = apiErrors.errors.join(", ");

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            setErrors({ general: combinedMessage });
            toast.error(combinedMessage);
          } else {
            setErrors({ general: errorMessages });
            toast.error(errorMessages);
          }
        }
        // Handle error object format (like {message: "Validation failed", error: {field: "error"}})
        else if (
          apiErrors?.error &&
          typeof apiErrors.error === "object" &&
          !Array.isArray(apiErrors.error)
        ) {
          const fieldErrors = {};

          // Extract field-specific errors
          Object.entries(apiErrors.error).forEach(([field, msg]) => {
            fieldErrors[field] = msg;
          });

          // Build error messages for toast
          const errorMessages = Object.values(fieldErrors).join(", ");

          if (apiErrors.message) {
            const combinedMessage = `${apiErrors.message}: ${errorMessages}`;
            if (!fieldErrors.general) {
              fieldErrors.general = combinedMessage;
            }
            setErrors(fieldErrors);
            toast.error(combinedMessage);
          } else {
            if (!fieldErrors.general && errorMessages) {
              fieldErrors.general = errorMessages;
            }
            setErrors(fieldErrors);
            toast.error(errorMessages);
          }
        }
        // Handle simple message or error string
        else {
          const message =
            apiErrors?.message ||
            apiErrors?.error ||
            "Failed to create card type";
          setErrors({ general: message });

          // If both message and error exist, show both
          if (apiErrors?.message && apiErrors?.error) {
            const errorText =
              typeof apiErrors.error === "string"
                ? apiErrors.error
                : JSON.stringify(apiErrors.error);
            toast.error(`${apiErrors.message}: ${errorText}`);
          } else {
            toast.error(message);
          }
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      active: true,
    });
    setErrors({});
  };

  // Modal handlers
  const openNewCardModal = () => {
    if (showUpdateModal) closeUpdateModal();
    if (showDeleteModal) closeDeleteModal();

    setModalType("Add");
    setCardType({});
    setCard_id(null);
    resetForm();
    setshowNewCardModal(true);
  };

  const closeNewCardModal = () => {
    setshowNewCardModal(false);
    resetForm();
  };

  const openUpdateModal = async (record) => {
    if (showNewCardModal) closeNewCardModal();
    if (showDeleteModal) closeDeleteModal();
    try {
      setLoading(true);
      const response = await api.get(`job_helpers/card_type/get/${record._id}`);
      if (response.status === 200 || response.status === 201) {
        const cards = response?.data?.data;
        setSelectedCard(cards);
        setCardType(cards);
        setCard_id(cards?._id);
        setFormData({
          name: cards?.name || "",
          description: cards?.description || "",
          active: cards?.active !== false, // Default to true if not explicitly false
        });
        setModalType("edit");
        setErrors({});
        setShowUpdateModal(true);
      } else {
        toast.error("Failed to load card type data. Please try again.");
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("An error occurred while fetching data.");
    }
    setLoading(false);
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    resetForm();
  };

  const openDeleteModal = (card) => {
    if (showNewCardModal) closeNewCardModal();
    if (showUpdateModal) closeUpdateModal();

    setSelectedCard(card);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
  };

  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  };
  const handlePageChange = (params) => {
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
    //getCardType();
    /* dispatch(
      get_decline_reasons({
        data: {
          page: +params.page + 1,
          size: params.pageSize,
        },
      })
    ); */
  };
  const onFilterChange = React.useCallback((filterModel) => {
    let ruless = [];
    if (filterModel?.items?.length === 0) {
      /* getMerchantList({
        page: 1,
        size: paginationModel.pageSize,
      }); */
      getCardType();
    }
    // eslint-disable-next-line array-callback-return
    filterModel.items?.map((rule) => {
      ruless = [
        ...ruless,
        {
          field: `${rule.field}`,
          op:
            rule.operator === "contains"
              ? "cn"
              : rule.operator === "equals"
              ? "eq"
              : rule.operator === "is"
              ? "eq"
              : rule.operator === "="
              ? "eq"
              : rule.operator === "!="
              ? "not"
              : rule.operator === ">"
              ? "gt"
              : rule.operator === ">="
              ? "gte"
              : rule.operator === "<"
              ? "lt"
              : rule.operator === "<="
              ? "lte"
              : rule.operator,
          data: rule.value
            ? rule.value
            : rule.value === 0
            ? rule.value
            : rule.value === false
            ? rule.value
            : null,
        },
      ];
    });
    setQueryOptions({
      groupOp: filterModel.logicOperator.toUpperCase(),
      rules: ruless,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNewFilter = () => {
    setPaginationModel({ pageSize: paginationModel.pageSize, page: 1 });
    let payload = {
      page: 1,
      size: paginationModel.pageSize,
    };
    if (queryOptions.groupOp && queryOptions.rules.length > 0) {
      payload.filters = queryOptions;
    }
    getCardType({ ...payload });
  };

  const listings = card?.cardTypes?.filter((record) => {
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

  const customExportData = () => {
    if (!Array.isArray(listings)) return [];
    const headers = [
      "Sr#",
      "Name",
      "Description",
      "Status",
      "Created At",
      "Updated At",
    ];
    const dataToExport = listings?.map((record, index) => ({
      serial: index + 1,
      name: record.name || "-",
      description: record.description || "-",
      status: record?.active ? "Active" : "Inactive",
      createdAt: record.createdAt
        ? dayjs(record.createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
      updatedAt: record.updatedAt
        ? dayjs(record.updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
        : "-",
    }));

    const fileName = `CardType_${dayjs().utc().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Card Type Report");
  };

  return (
    <div>
      <Toaster />
      <PageHeader
        onClick={openNewCardModal}
        buttonTitle="Add New"
        title={
          <span className="flex items-center gap-2">
            <IdCard className="w-6 h-6" /> Card Type Management
          </span>
        }
        exportButton={{ enabled: true, onClick: customExportData }}
        handleRefresh={getCardType}
      />
      <div className="bg-white my-3 border border-gray-200 dark:border-gray-700 rounded relative">
        {rateLimitError && (!listings || listings.length === 0) && (
          <div
            className="absolute inset-0 flex items-center justify-center z-10"
            style={{ minHeight: "400px" }}
          >
            <div className="text-center p-4">
              <div className="flex justify-center mb-2 ">
                <svg
                  className="h-12 w-12 text-yellow-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <p className="text-base font-medium bg-white dark:bg-gray-900 text-yellow-700 dark:text-yellow-300">
                {rateLimitError}
              </p>
            </div>
          </div>
        )}
        <MUIDataTable
          columnDefs={columnDefs}
          items={listings?.map((record, index) => {
            let counter = index + 1;
            const { name, description, active, createdAt, updatedAt } = record;
            return {
              records: record,
              counter,
              name,
              description,
              active,
              createdAt: createdAt
                ? dayjs(createdAt).utc().format("ddd, MMM D, YYYY h:mm A")
                : "-",
              updatedAt: updatedAt
                ? dayjs(updatedAt).utc().format("ddd, MMM D, YYYY h:mm A")
                : "-",
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={card?.totalCount}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          //onFilterModelChange={onFilterChange}
          searchable="Yes"
          //pagination="No"
          paginationMode="client"
          disableColumnMenu="No"
          //handleNewFilter={handleNewFilter}
        />
      </div>
      {/* Add/Update Card Type Modal */}
      {(showNewCardModal || showUpdateModal) && (
        <Modal
          open={!(showNewCardModal || showUpdateModal)}
          cancelButtonRef={cancelButtonRef}
          handleModal={showUpdateModal ? closeUpdateModal : closeNewCardModal}
          handleModalSubmit={
            modalType === "edit" ? handleUpdateCardType : handleCreateCardType
          }
          isLoading={isSubmitting}
          modalType={modalType === "edit" ? "edit" : "create"}
          saveButtonText={
            modalType === "edit" ? "Update Card Type" : "Create Card Type"
          }
          className="max-w-lg"
          title={
            modalType === "edit" ? (
              <span className="flex items-center gap-2">
                <Edit className="w-5 h-5" /> Edit Card Type
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Create New Card Type
              </span>
            )
          }
        >
          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          {modalType === "edit" && cardType?.name && (
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400 italic">
              Editing: {cardType.name}
            </p>
          )}

          <div className="space-y-4">
            <div>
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
              />
            </div>

            <div>
              <FormTextArea
                name="description"
                label="Description"
                required
                errors={errors}
                value={formData.description || ""}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Enter Description"
              />
            </div>

            {modalType === "edit" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Status
                </label>
                <select
                  name="active"
                  value={formData.active}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      active: e.target.value === "true",
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary dark:bg-gray-800 dark:text-white text-sm transition-all duration-200"
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Delete Card Type Modal */}
      {showDeleteModal && selectedCard && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Card Type"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the card type{" "}
            <span className="font-semibold">"{selectedCard.name}"</span>? This
            action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
