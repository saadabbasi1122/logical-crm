import React from "react";
import Modal from "../../components/ui/Modal";
import * as Yup from "yup";
export default function OrphanedModal({
  open,
  cancelButtonRef,
  handleModal,
  comparisonData,
}) {
  return (
    <>
      <Modal
        open={open}
        cancelButtonRef={cancelButtonRef}
        handleModal={handleModal}
        className="max-w-4xl"
        title={
          <span className="flex items-center gap-2">
            <span className="truncate">Orphaned Model</span>
          </span>
        }
      >
        {comparisonData && (
          <div className="mt-6 px-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Orphaned Results
            </h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    {Object.entries(comparisonData).map(([key]) => (
                      <th
                        key={key}
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                      >
                        {key.split(/(?=[A-Z])/).join(" ")}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  <tr>
                    {Object.entries(comparisonData).map(([key, value]) => (
                      <td
                        key={key}
                        className="px-6 py-4 text-sm text-gray-900 align-top"
                      >
                        {Array.isArray(value) ? (
                          value.length > 0 ? (
                            <ul className="list-disc pl-5">
                              {value.map((item, index) => (
                                <li key={index}>
                                  {typeof item === "boolean"
                                    ? item
                                      ? "Yes"
                                      : "No"
                                    : item}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            "No items"
                          )
                        ) : typeof value === "boolean" ? (
                          value ? (
                            "Yes"
                          ) : (
                            "No"
                          )
                        ) : (
                          value || "N/A"
                        )}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
