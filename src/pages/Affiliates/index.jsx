import React, { useState, useEffect, useMemo, useRef } from "react";
import { toast, Toaster } from "react-hot-toast";
import dayjs from "dayjs";
import usePermissions from "../../lib/userPermission";
import exportReport from "../../components/exportReport";
import MUIDataTable from "../../components/DataTable/muigrid";
import PageHeader from "../../components/PageHeader";
import AddUpdateAffiliateModal from "./AddUpdateAffiliateModal";
import Modal from "../../components/ui/Modal";

import { Edit, Trash, Users } from "lucide-react";
import jsonAffiliates from "./mockData.json";
import { FaAffiliatetheme } from "react-icons/fa";

export default function Affiliates() {
  const [affiliates, setAffiliates] = useState([]);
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
  const [selectedAffiliate, setSelectedAffiliate] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cancelButtonRef = useRef(null);

  // Mock data from JSON file
  const mockAffiliates = useMemo(() => jsonAffiliates, []);

  useEffect(() => {
    fetchAffiliates();
  }, []);

  const refreshAffiliates = () => {
    setTimeout(() => {
      fetchAffiliates();
    }, 300);
  };

  const fetchAffiliates = async () => {
    setLoading(true);
    try {
      // Using mock data for now - replace with actual API call
      const mockData = {
        records: mockAffiliates,
        totalItems: mockAffiliates.length,
      };
      setAffiliates(mockData);
    } catch (error) {
      console.error("Error fetching affiliates:", error);
      setAffiliates({ records: [], totalItems: 0 });
      toast.error("Failed to fetch affiliates");
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setModalMode("add");
    setSelectedAffiliate(null);
    setShowModal(true);
  };

  const openUpdateModal = (affiliate) => {
    setModalMode("update");
    setSelectedAffiliate(affiliate);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedAffiliate(null);
  };

  const openDeleteModal = (affiliate) => {
    setSelectedAffiliate(affiliate);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedAffiliate(null);
  };

  const handleModalSuccess = () => {
    fetchAffiliates(); // Refresh the data
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!selectedAffiliate) {
      toast.error("No affiliate selected");
      return;
    }

    setIsSubmitting(true);
    try {
      // Simulate API call - replace with actual delete API
      await new Promise((resolve) => setTimeout(resolve, 1000));

      console.log("Delete affiliate:", selectedAffiliate);
      toast.success("Affiliate deleted successfully");

      closeDeleteModal();
      fetchAffiliates(); // Refresh the data
    } catch (error) {
      console.error("Error deleting affiliate:", error);
      toast.error("Failed to delete affiliate");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (date) => {
    return date ? dayjs(date).format("ddd, MMM D, YYYY h:mm A") : "-";
  };

  const customExportData = () => {
    const headers = [
      "Sr#",
      "Full Name",
      "Company Name",
      "Email",
      "Phone",
      "Commission",
      "Active",
      "Lead Campaign",
      "Created At",
    ];
    const dataToExport = affiliates?.records?.map((affiliate, index) => ({
      serial: index + 1,
      fullName: affiliate.fullName || "-",
      companyName: affiliate.companyName || "-",
      email: affiliate.email || "-",
      phone: affiliate.phone || "-",
      commission: affiliate.commission || "-",
      active: affiliate.active || "-",
      leadCampaign: affiliate.leadCampaign || "-",
      createdAt: formatDate(affiliate.createdAt),
    }));

    const fileName = `Affiliates_${dayjs().format("YYYY-MM-DD")}`;
    exportReport(dataToExport, headers, fileName, "Affiliates Report");
  };

  const columnDefs = [
    { headerName: "#", field: "counter", width: 10, filterable: false },
    {
      headerName: "Actions",
      field: "actions",
      renderCell: (params) => {
        const affiliate = params.row.records;
        return (
          <div className="flex items-center justify-center gap-1 mt-2">
            <button
              onClick={() => openUpdateModal(affiliate)}
              className="p-1.5 text-primary hover:text-white hover:bg-primary cursor-pointer dark:text-primary dark:hover:text-primary/80 bg-primary/10 dark:bg-primary/20 rounded-md transition-colors duration-200"
              title="Edit Affiliate"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => openDeleteModal(affiliate)}
              className="p-1.5 cursor-pointer text-red-600 hover:text-white dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-600 dark:bg-red-900/30 rounded-md transition-colors duration-200"
              title="Delete Affiliate"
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
      headerName: "Full Name",
      field: "fullName",
      flex: 1,
      pinnable: true,
      minWidth: 180,
    },
    { headerName: "Company Name", field: "companyName", flex: 1 },
    {
      headerName: "Active",
      field: "active",
      flex: 1,
      filterable: false,
      renderCell: (params) =>
        params?.row?.records?.active === "Yes" ? (
          <span className="text-xs font-medium">Yes</span>
        ) : (
          <span className="  text-xs font-medium">No</span>
        ),
    },
    { headerName: "Email", field: "email", minWidth: 230 },
    {
      headerName: "Lead Campaign",
      field: "leadCampaign",
      flex: 1,
      renderCell: (params) => (
        <div className="flex items-center gap-1">
          <span className=" hover:text-gray-700 cursor-pointer">
            {params?.row?.records?.leadCampaign}
          </span>
          <svg
            className="w-4 h-4 text-primary"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </div>
      ),
    },
  ];

  const handlePageSizeChange = (newPageSize) => {
    setPaginationModel({ ...paginationModel, pageSize: newPageSize });
  };

  const handlePageChange = (params) => {
    setPaginationModel({ pageSize: params.pageSize, page: params.page + 1 });
  };

  const listings = affiliates?.records?.filter((record) => {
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
        title={
          <span className="flex items-center gap-2">
            <FaAffiliatetheme className="w-6 h-6" /> Affiliates Accounts
          </span>
        }
        onClick={openAddModal}
        buttonTitle="Add New"
        exportButton={{ enabled: true, onClick: customExportData }}
        handleRefresh={refreshAffiliates}
      />
      <div className="bg-white dark:bg-gray-900 my-3 border border-gray-200 dark:border-gray-700 rounded">
        <MUIDataTable
          columnDefs={columnDefs}
          items={listings?.map((record, index) => {
            let counter = index + 1;
            const {
              fullName,
              companyName,
              email,
              active,
              leadCampaign,
              createdAt,
            } = record;
            return {
              records: record,
              counter,
              fullName,
              companyName,
              email,
              active,
              leadCampaign,
              createdAt: dayjs(createdAt).format("ddd, MMM D, YYYY h:mm A"),
            };
          })}
          onPaginationModelChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          totalItems={affiliates?.totalItems}
          searchText={searchText}
          setSearchText={setSearchText}
          paginationModel={paginationModel}
          isLoading={loading}
          searchable="Yes"
          paginationMode="client"
          disableColumnMenu="No"
        />
      </div>

      {/* Add/Update Affiliate Modal */}
      <AddUpdateAffiliateModal
        isOpen={showModal}
        onClose={closeModal}
        onSuccess={handleModalSuccess}
        affiliate={selectedAffiliate}
        mode={modalMode}
      />

      {/* Delete Affiliate Modal */}
      {showDeleteModal && selectedAffiliate && (
        <Modal
          open={!showDeleteModal}
          cancelButtonRef={cancelButtonRef}
          handleModal={closeDeleteModal}
          handleModalSubmit={handleDelete}
          isLoading={isSubmitting}
          modalType="delete"
          deleteButtonText="Delete Affiliate"
          className="max-w-md"
          title="Confirm Delete"
        >
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to delete the affiliate{" "}
            <span className="font-semibold">
              "{selectedAffiliate?.fullName}"
            </span>
            ? This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
