import React, { useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";
import apiService from "../../services/api.service";
import Swal from "sweetalert2";
import { useLanguage } from "../../services/LanguageContext";

const AnnexureSubhead = () => {
  const [formData, setFormData] = useState({
    parentSubhead: "",
    childSubheads: [],
  });
  const [subheads, setSubheads] = useState([]);
  const [mappings, setMappings] = useState([]);
  const [editingParent, setEditingParent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const { t } = useLanguage();

  const udiseNo = jwtDecode(sessionStorage.getItem("token")).udiseNo;

  useEffect(() => {
    if (editingParent) fetchAllSubheads();
    else fetchUnusedSubheads();
    fetchMapping();
  }, [editingParent]);

  const fetchAllSubheads = async () => {
    try {
      setLoading(true);
      setFetchLoading(true);
      const res = await apiService.getbyid(
        "subheadmaster/getbyudise/",
        udiseNo
      );
      const filtered = res.data.filter(
        (s) =>
          !["Cash In Hand", "Current Period", "Opening Balance"].includes(
            s.subheadName
          )
      );
      setSubheads(filtered);
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
      setFetchLoading(false);
    }
  };

  const fetchUnusedSubheads = async () => {
    try {
      setLoading(true);
      setFetchLoading(true);
      const res = await apiService.getbyid(
        "subheadmaster/getUnusedSubheads/",
        udiseNo
      );
      const filtered = res.data.filter(
        (s) =>
          !["Cash In Hand", "Current Period", "Opening Balance"].includes(
            s.subheadName
          )
      );
      setSubheads(filtered);
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
      setFetchLoading(false);
    }
  };

  const fetchMapping = async () => {
    try {
      const res = await apiService.getbyid("annexure/getGrouped/", udiseNo);
      setMappings(res.data || []);
    } catch (err) {
      console.error("Error:", err);
    }
  };

  const handleParentChange = (e) => {
    const value = e.target.value;
    setFormData((prev) => ({
      ...prev,
      parentSubhead: value,
      childSubheads: prev.childSubheads.filter((id) => id !== value),
    }));
  };

  const handleChildCheckbox = (e) => {
    const { value, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      childSubheads: checked
        ? [...prev.childSubheads, value]
        : prev.childSubheads.filter((v) => v !== value),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const payload = {
        parentSubheadMasterId: Number(formData.parentSubhead),
        childSubheadMasterIds: formData.childSubheads.map((id) => Number(id)),
        school: Number(udiseNo),
      };

      if (editingParent) {
        await apiService.put(`annexure/${editingParent}`, payload);
        Swal.fire(
          t("annexureform.updated", "Updated"),
          t("annexureform.updateSuccess", "Mapping updated successfully."),
          "success"
        );
      } else {
        await apiService.post("annexure/", payload);
        Swal.fire(
          t("annexureform.saved", "Saved"),
          t("annexureform.saveSuccess", "Mapping created successfully."),
          "success"
        );
      }

      setEditingParent(null);
      setFormData({ parentSubhead: "", childSubheads: [] });
      fetchUnusedSubheads();
      fetchMapping();
    } catch (err) {
      Swal.fire(
        t("annexureform.error", "Error"),
        t("annexureform.saveError", "Something went wrong while saving!"),
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (parentId, childIds) => {
    setFormData({
      parentSubhead: parentId.toString(),
      childSubheads: childIds.split(","),
    });
    setEditingParent(parentId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setEditingParent(null);
    setFormData({ parentSubhead: "", childSubheads: [] });
    fetchUnusedSubheads();
  };

  const handleDelete = async (parentId) => {
    const confirm = await Swal.fire({
      title: t("annexureform.confirmTitle", "Are you sure?"),
      text: t(
        "annexureform.confirmText",
        "This will permanently delete the mapping!"
      ),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t(
        "annexureform.confirmDeleteButton",
        "Yes, delete it!"
      ),
      cancelButtonText: t("annexureform.cancel", "Cancel"),
    });
    if (!confirm.isConfirmed) return;

    try {
      setLoading(true);
      await apiService.deleteById(
        `annexure/deleteByParentId/${parentId}/school/${udiseNo}`
      );
      fetchMapping();
      fetchUnusedSubheads();
      Swal.fire(
        t("annexureform.deleted", "Deleted"),
        t("annexureform.deleteSuccess", "Mapping deleted successfully."),
        "success"
      );
    } catch {
      Swal.fire(
        t("annexureform.error", "Error"),
        t("annexureform.deleteFailed", "Failed to delete mapping."),
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = () => {
    const filtered = subheads.filter(
      (s) => s.subheadId.toString() !== formData.parentSubhead
    );
    setFormData((prev) => ({
      ...prev,
      childSubheads: filtered.map((s) => s.subheadId.toString()),
    }));
  };

  const handleUnselectAll = () => {
    setFormData((prev) => ({ ...prev, childSubheads: [] }));
  };

  if (fetchLoading) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: "300px" }}
      >
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container my-4">
      <div className="card shadow-sm border-0 rounded-3">
        <div className="card-body">
          <h5 className="fw-bold text-primary mb-3">
            {t("annexureform.heading", "Annexure Subhead Mapping")}
          </h5>
          <form onSubmit={handleSubmit}>
            {/* Parent Subhead */}
            <div className="mb-3">
              <label className="form-label fw-semibold">
                {t("annexureform.mainSubhead", "Main Subhead")}
              </label>
              <select
                className="form-select"
                value={formData.parentSubhead}
                onChange={handleParentChange}
                disabled={loading}
              >
                <option value="">
                  {t("annexureform.selectMainSubhead", "Select main Subhead")}
                </option>
                {subheads.map((s) => (
                  <option key={s.subheadId} value={s.subheadId}>
                    {s.subheadName}
                  </option>
                ))}
              </select>
            </div>

            {/* Child Subheads */}
            <div className="mb-3">
              <label className="form-label fw-semibold">
                {t("annexureform.subheads", "Subheads")}
              </label>
              <div className="d-flex justify-content-end mb-2 gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary"
                  onClick={handleSelectAll}
                  disabled={!formData.parentSubhead}
                >
                  {t("annexureform.selectAll", "Select All")}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={handleUnselectAll}
                >
                  {t("annexureform.unselectAll", "Unselect All")}
                </button>
              </div>

              <div
                className="p-2 border rounded bg-light"
                style={{ maxHeight: "220px", overflowY: "auto" }}
              >
                {subheads
                  .filter(
                    (s) => s.subheadId.toString() !== formData.parentSubhead
                  )
                  .map((s) => (
                    <div
                      key={s.subheadId}
                      className="form-check mb-1 small d-flex align-items-center"
                    >
                      <input
                        type="checkbox"
                        className="form-check-input me-2"
                        id={`child-${s.subheadId}`}
                        value={s.subheadId}
                        checked={formData.childSubheads.includes(
                          s.subheadId.toString()
                        )}
                        onChange={handleChildCheckbox}
                      />
                      <label
                        htmlFor={`child-${s.subheadId}`}
                        className="form-check-label"
                      >
                        {s.subheadName}
                      </label>
                    </div>
                  ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="d-flex justify-content-end gap-2">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={
                  loading ||
                  !formData.parentSubhead ||
                  formData.childSubheads.length === 0
                }
              >
                {loading
                  ? t("annexureform.saving", "Saving...")
                  : editingParent
                  ? t("annexureform.updateMapping", "Update Mapping")
                  : t("annexureform.saveMapping", "Save Mapping")}
              </button>
              {editingParent && (
                <button
                  type="button"
                  className="btn btn-outline-danger"
                  onClick={handleCancelEdit}
                >
                  {t("annexureform.cancel", "Cancel")}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Table */}
      <div className="card shadow-sm border-0 rounded-3 mt-4">
        <div className="card-body">
          <h6 className="fw-bold text-secondary mb-3">
            {t(
              "annexureform.existingMappingsHeading",
              "Existing Main Subhead–Subheads Mappings"
            )}
          </h6>
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-primary">
                <tr>
                  <th>{t("annexureform.mainSubhead", "Main Subhead")}</th>
                  <th>{t("annexureform.subheads", "Subheads")}</th>
                  <th className="text-center">
                    {t("annexureform.actions", "Actions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {mappings.length > 0 ? (
                  mappings.map((m, i) => (
                    <tr key={i}>
                      <td className="fw-semibold">{m.parentName}</td>
                      <td>{m.childNames}</td>
                      <td className="text-center">
                        <button
                          className="btn btn-sm btn-outline-success me-2"
                          onClick={() => handleEdit(m.parentId, m.childIds)}
                          disabled={loading}
                        >
                          {t("annexureform.edit", "Edit")}
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(m.parentId)}
                          disabled={loading}
                        >
                          {t("annexureform.delete", "Delete")}
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="text-center text-muted py-3">
                      {t("annexureform.noMappingsFound", "No mappings found.")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnnexureSubhead;
