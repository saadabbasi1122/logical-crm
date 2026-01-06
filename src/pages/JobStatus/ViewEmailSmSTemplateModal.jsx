import React from "react";
import Modal from "../../components/ui/Modal";
import { Eye, ArrowLeft } from "lucide-react";

export default function ViewEmailSmSTemplateModal({
  isOpen,
  onClose,
  templateData,
  type = "email", // "email" or "sms"
}) {
  if (!templateData) {
    return null;
  }

  const handleBack = () => {
    onClose();
  };

  const isEmail = type === "email";
  const templateTitle = isEmail
    ? templateData?.subject || "-"
    : templateData?.title || "-";

  return (
    <Modal
      open={!isOpen}
      cancelButtonRef={null}
      handleModal={onClose}
      handleModalSubmit={(e) => {
        e.preventDefault();
        // Back button handles its own action via onBack prop
        handleBack();
      }}
      isLoading={false}
      modalType="view"
      showBackButtonLayout={true}
      onBack={handleBack}
      backButtonText="Back"
      className="max-w-2xl"
      title={
        <span className="flex items-center gap-2">
          <button
            onClick={handleBack}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
            title="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <Eye className="w-5 h-5" />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            View {isEmail ? "Email" : "SMS"} Template
          </span>
          -
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {templateTitle}
          </span>
        </span>
      }
    >
      {templateData && (
        <div className="space-y-4 sm:space-y-6 grid grid-cols-1 gap-4">
          {/* Template Structure */}
          <div>
            <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white mb-3 sm:mb-4">
              {isEmail ? "Email" : "SMS"} Structure
            </h4>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {isEmail ? "Email Structure (HTML)" : "SMS Structure"}
              </label>
              <div className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-800 dark:text-gray-200 min-h-[200px] max-h-[400px] overflow-y-auto whitespace-pre-wrap">
                {templateData.structure || "-"}
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
