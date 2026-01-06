import React from "react";
import Modal from "../../components/ui/Modal";
import FormTextInput from "../../components/ui/FormTextInput";
import FormCheckbox from "../../components/ui/FormCheckbox";
import CustomSelect from "../../components/ui/CustomSelect";
import ColorSelect from "../../components/ui/ColorSelect";
import { Plus, Edit, Trash } from "lucide-react";

export default function AddUpdateMerchantModal({
  open,
  cancelButtonRef,
  handleModal,
  handleFormSubmit,
  isLoading,
  modalMode,
  errors,
  formData,
  setFormData,
  addDomainField,
  removeDomainField,
  handleDomainChange,
  selectTheme,
}) {
  return (
    <Modal
      open={open}
      cancelButtonRef={cancelButtonRef}
      handleModal={handleModal}
      handleModalSubmit={handleFormSubmit}
      isLoading={isLoading}
      modalType={modalMode === "create" ? "create" : "edit"}
      saveButtonText={
        modalMode === "create" ? "Create Merchant" : "Update Merchant"
      }
      className="max-w-6xl"
      title={
        modalMode === "create" ? (
          <span className="flex items-center gap-2">
            <Plus className="w-5 h-5 flex-shrink-0" />
            <span className="truncate">Create New Merchant</span>
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Edit className="w-5 h-5 flex-shrink-0" />
            <span className="truncate">Update Merchant</span>
          </span>
        )
      }
    >
      {errors?.general && (
        <div className=" mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
          {errors.general}
        </div>
      )}

      <div className="space-y-4 sm:space-y-6">
        {/* Basic Information */}
        <div>
          <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white mb-3 sm:mb-4">
            Basic Information
          </h4>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <FormTextInput
                name="name"
                label="Merchant Name"
                required
                errors={errors}
                value={formData.name || ""}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Enter Merchant Name"
              />
            </div>

            <div>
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

            <div>
              <FormTextInput
                name="company"
                label="Company"
                required
                errors={errors}
                value={formData.company || ""}
                onChange={(e) =>
                  setFormData({ ...formData, company: e.target.value })
                }
                placeholder="Enter Company Name"
              />
            </div>

            <div className="lg:col-span-1">
              <FormTextInput
                name="supportMail"
                label="Support Email"
                required
                errors={errors}
                value={formData.supportMail || ""}
                onChange={(e) =>
                  setFormData({ ...formData, supportMail: e.target.value })
                }
                placeholder="example@gmail.com"
              />
            </div>

            <div className="lg:col-span-1">
              <FormTextInput
                name="initiateTicketName"
                label="Initiate Ticket Name"
                errors={errors}
                value={formData.initiateTicketName || ""}
                maxLength={6}
                minLength={3}
                required="true"
                pattern="[A-Z]{3,6}"
                title="Enter minimum 3 and maximum 6 uppercase letters (A-Z)"
                onChange={(e) => {
                  const onlyLettersUpper = e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z]/g, "")
                    .slice(0, 6);
                  setFormData({
                    ...formData,
                    initiateTicketName: onlyLettersUpper,
                  });
                }}
                placeholder="Enter Initiate Ticket Name"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Enter minimum 3 and maximum 6 uppercase letters (A-Z). Numbers
                and special characters are not allowed.
              </p>
            </div>
          </div>
        </div>

        {/* Database Configuration */}
        <div>
          <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white mb-3 sm:mb-4">
            Database Configuration
            {modalMode === "edit" && (
              <span className="text-xs sm:text-sm text-gray-500 ml-2 font-normal">
                (Read-only in edit mode)
              </span>
            )}
          </h4>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <FormTextInput
                name="databaseInfo.name"
                label="Database Name"
                required={modalMode === "create"}
                disabled={modalMode === "edit"}
                errors={errors}
                value={formData.databaseInfo?.name || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    databaseInfo: {
                      ...formData.databaseInfo,
                      name: e.target.value,
                    },
                  })
                }
                placeholder="Enter Database name"
              />
            </div>

            <div className="lg:col-span-1">
              <FormTextInput
                name="databaseInfo.uri"
                label="Database URI"
                required={modalMode === "create"}
                disabled={modalMode === "edit"}
                errors={errors}
                value={formData.databaseInfo?.uri || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    databaseInfo: {
                      ...formData.databaseInfo,
                      uri: e.target.value,
                    },
                  })
                }
                placeholder="mongodb://localhost:27017/database"
              />
            </div>
          </div>
        </div>

        {/* Status Information */}
        <div>
          <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white mb-3 sm:mb-4">
            Status Information
          </h4>
          <div className="grid grid-cols-1 lg:grid-cols-1 gap-4">
            <div>
              <FormCheckbox
                name="statusInfo.isAgency"
                labelText="Is Agency"
                checked={formData.statusInfo?.isAgency || false}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    statusInfo: {
                      ...formData.statusInfo,
                      isAgency: e.target.checked,
                    },
                  })
                }
                errors={errors}
              />
            </div>
          </div>
        </div>

        {/* Theme Configuration */}
        <div>
          <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white mb-3 sm:mb-4">
            Theme Configuration
          </h4>
          <div className="space-y-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Primary Color */}
              <div>
                <ColorSelect
                  name="themeConfiguration.primaryColor"
                  label="Primary Color"
                  value={formData.themeConfiguration?.primaryColor || "#3B82F6"}
                  onChange={(value) =>
                    setFormData({
                      ...formData,
                      themeConfiguration: {
                        ...formData.themeConfiguration,
                        primaryColor: value,
                      },
                    })
                  }
                  options={[]}
                  errors={errors}
                />
              </div>

              {/* Secondary Color */}
              <div>
                <ColorSelect
                  name="themeConfiguration.secondaryColor"
                  label="Secondary Color"
                  value={
                    formData.themeConfiguration?.secondaryColor || "#1F2937"
                  }
                  onChange={(value) =>
                    setFormData({
                      ...formData,
                      themeConfiguration: {
                        ...formData.themeConfiguration,
                        secondaryColor: value,
                      },
                    })
                  }
                  options={[]}
                  errors={errors}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Font Family */}
              <div>
                <CustomSelect
                  name="themeConfiguration.fontFamily"
                  label="Font Family"
                  value={formData.themeConfiguration?.fontFamily || "Inter"}
                  onChange={(value) =>
                    setFormData({
                      ...formData,
                      themeConfiguration: {
                        ...formData.themeConfiguration,
                        fontFamily: value,
                      },
                    })
                  }
                  options={
                    selectTheme?.fontFamily?.map((font) => ({
                      value: font.value,
                      label: font.name,
                    })) || []
                  }
                  valueProp="value"
                  labelProp="label"
                  errors={errors}
                />
              </div>

              {/* Border Radius */}
              <div>
                <CustomSelect
                  name="themeConfiguration.borderRadius"
                  label="Border Radius"
                  value={formData.themeConfiguration?.borderRadius || "8px"}
                  onChange={(value) =>
                    setFormData({
                      ...formData,
                      themeConfiguration: {
                        ...formData.themeConfiguration,
                        borderRadius: value,
                      },
                    })
                  }
                  options={
                    selectTheme?.borderRadius?.map((radius) => ({
                      value: radius.value,
                      label:
                        radius.value === "0px"
                          ? "0px (Square)"
                          : radius.value === "999px"
                          ? "999px (Full Rounded)"
                          : radius.value,
                    })) || []
                  }
                  valueProp="value"
                  labelProp="label"
                  errors={errors}
                />
              </div>
            </div>

            {/* Dark Mode */}
            <div>
              <FormCheckbox
                name="themeConfiguration.darkMode"
                labelText="Enable Dark Mode"
                checked={formData.themeConfiguration?.darkMode || false}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    themeConfiguration: {
                      ...formData.themeConfiguration,
                      darkMode: e.target.checked,
                    },
                  })
                }
                errors={errors}
              />
            </div>
          </div>
        </div>

        {/* Domains */}
        <div>
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-4 mb-3 sm:mb-4">
            <h4 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white">
              Domains
            </h4>
            <button
              type="button"
              onClick={addDomainField}
              className="self-start sm:self-auto text-primary hover:text-primary/80 text-sm flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/5 hover:bg-primary/10 transition-colors duration-200 border border-primary/20"
            >
              <Plus className="w-4 h-4" /> Add Domain
            </button>
          </div>

          {/* Primary Domain - Show only in edit mode */}
          {modalMode === "edit" && formData.primaryDomains && (
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Primary Domain{" "}
                <span className="text-gray-500">(Read-only)</span>
              </label>
              <div className="px-3 py-2 bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-400 cursor-not-allowed">
                {formData.primaryDomains}
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Primary domain is assigned by the system and cannot be modified
                or deleted.
              </p>
            </div>
          )}

          {/* Other Domains */}
          {(!formData.domains || formData.domains.length === 0) &&
          (!formData.primaryDomains || modalMode === "create") ? (
            <div className="p-4 sm:p-6 bg-gray-50 dark:bg-gray-800/50 rounded-lg text-center">
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                No domains configured.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {formData.domains.map((domain, index) => (
                <div
                  key={index}
                  className="flex flex-col sm:flex-row gap-0 p-1 bg-gray-50 dark:bg-gray-800/50 rounded-lg"
                >
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Domain #{index + 1}{" "}
                      {index === 0 && modalMode === "create" && (
                        <span className="text-red-500">*</span>
                      )}
                    </label>
                    <input
                      type="text"
                      value={domain}
                      onChange={(e) =>
                        handleDomainChange(index, e.target.value)
                      }
                      className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary dark:text-white text-sm transition-all duration-200"
                      placeholder="e.g., example.com"
                    />
                  </div>
                  {formData.domains.length > 0 && (
                    <button
                      type="button"
                      onClick={() => removeDomainField(index)}
                      className="self-end sm:self-center p-2 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-all duration-200 flex items-center justify-center mt-4"
                      title="Remove domain"
                    >
                      <Trash className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
