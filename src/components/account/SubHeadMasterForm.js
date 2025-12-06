// src/components/account/Masters/SubHeadMasterForm.js
import React, { useState, useEffect, use } from "react";
import { Edit, Save, XCircle, ListPlus } from "lucide-react";
import { data, Link } from "react-router-dom";
import mandatoryFields from "../../services/mandatoryField";
import apiService from "../../services/api.service";
import { jwtDecode } from "jwt-decode";
import showAlert from "../../services/alert";
import { useLanguage } from '../../services/LanguageContext';


const initialFormData = {
  id: null,
  subheadName: "",
  subHeadCode: "", // Unique numeric code
  parentHeadId: "", // ID of the HeadMaster it belongs to
  isProfitLossItem: false,
  isBalanceSheetItem: false,
  status: "Active",
};

const SubHeadMasterForm = () => {
  const [formData, setFormData] = useState(initialFormData);
  const [subHeadList, setSubHeadList] = useState([]);
  const [parentHeads, setParentHeads] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterParentHead, setFilterParentHead] = useState("");
  const udiseNo = jwtDecode(sessionStorage.getItem("token")).udiseNo;
  const [nextId, setNextId] = useState(null);
      const { t} = useLanguage();
  
  const isMarathi = (text) =>
    /^[\u0900-\u097F\u200C\u200D\s.,'"\-!?()]*$/.test(text);

  useEffect(() => {
    fetchParentHeads();
  }, []);

  useEffect(() => {
    fetchSubHeads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parentHeads]);

  const fetchParentHeads = async () => {
    try {
      const response = await apiService.getdata(`headmaster/`);
      // const filteredresponse = response.data.filter((data) => {
      //   const name = data.headName?.toLowerCase();
      //   return (
      //     name !== "sundry debtors" &&
      //     name !== "sundry creditors" &&
      //     name !== "cash in hand" &&
      //     name !=="bank accounts" &&
      //     name !=="bank occ a/c" &&
      //     name !=="bank od a/c."
      //   );
      // });

      setParentHeads(response.data || []);
    } catch (err) {
      setError(t ('subHeadMasterForm.headDataError','Failed to fetch Head') + err.message);
    }
  };

  const idIncrement = async () => {
    await apiService
      .getdata("subheadmaster/next-id")
      .then((res) => setNextId(res.data));
  };
  useEffect(() => {
    idIncrement();
  }, []);

  const protectedSubHeads = [
    "Cash in Hand",
    "Current Period",
    "Opening Balance",
  ];

  const protectedParentHeads = [
    "Sundry Creditors",
    "Sundry Debtors",
    "Bank Accounts",
    "Bank OCC A/C",
    "Bank OD A/C",
  ];

  const isProtectedSubHead = (subHead) => {
    const name = subHead.subheadName?.toLowerCase();
    const parentName = subHead.parentHeadName?.toLowerCase();

    const isProtectedByName = protectedSubHeads.some(
      (n) => n.toLowerCase() === name
    );
    const isProtectedByParent = protectedParentHeads.some(
      (n) => n.toLowerCase() === parentName
    );

    return isProtectedByName || isProtectedByParent;
  };

  const fetchSubHeads = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiService.getdata(
        `subheadmaster/getbyudise/${udiseNo}`
      );      

      const subHeads = (response.data || []).map((sh) => ({
        ...sh,
        id: sh.subheadId,
        subHeadCode: sh.subheadId,
        parentHeadId: sh.headId.headId,
        parentHeadName:sh.headId.headName
      }));
      setSubHeadList(subHeads);
    } catch (err) {
      setError(t ('subHeadMasterForm.subHeadFetchError','Error while fetching Sub Head:') + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    let newFormData = {
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    };

    // Numeric validation for subHeadCode
    if (name === "subHeadCode") {
      if (value && !/^\d*$/.test(value)) {
        setError(t ('subHeadMasterForm.subHeadCodeNumericError','Sub Head code must contain only numbers.'));
        setFormData(newFormData);
        return;
      }
    }
    // Duplicate check for subheadName
    if (name === "subheadName") {
      const duplicateName = subHeadList.some(
        (sh) =>
          sh.subheadName &&
          sh.subheadName.toLowerCase() === value.toLowerCase() &&
          sh.id !== formData.id
      );

      if (isMarathi(value)) {
        setError(
          t ('subHeadMasterForm.languageInstruction','Please use English language only. Press Windows key + Spacebar to change language.')
        );
        setFormData(newFormData);
        return;
      }
      if (duplicateName) {
        setError(t ('subHeadMasterForm.subHeadNameExists','This Sub Head name already exists.'));
        setFormData(newFormData);
        return;
      }
    }

    // Duplicate check for subHeadCode
    if (name === "subHeadCode") {
      const duplicateCode = subHeadList.some(
        (sh) =>
          sh.subHeadCode === Number(value) && sh.id !== Number(formData.id)
      );
      if (duplicateCode) {
        setError(t ('subHeadMasterForm.subHeadCodeExists','This Sub Head code already exists.'));
        setFormData(newFormData);
        return;
      }
    }

    // Handle isProfitLossItem & isBalanceSheetItem based on parentHeadId's headType
    if (name === "parentHeadId" && value) {
      const selectedParent = parentHeads.find((p) => p.headId === value);
      if (selectedParent) {
        if (
          selectedParent.headType === "Income" ||
          selectedParent.headType === "Expenses"
        ) {
          newFormData.isProfitLossItem = true;
          newFormData.isBalanceSheetItem = false;
        } else if (
          selectedParent.headType === "Assets" ||
          selectedParent.headType === "Liabilities" ||
          selectedParent.headType === "Capital"
        ) {
          newFormData.isProfitLossItem = false;
          newFormData.isBalanceSheetItem = true;
        } else {
          newFormData.isProfitLossItem = false;
          newFormData.isBalanceSheetItem = false;
        }
      }
    }

    setFormData(newFormData);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (error) return;

    if (!formData.subheadName || !formData.parentHeadId) {
      setError(t ('subHeadMasterForm.requiredFieldsError','Sub Head name, code, and main head are required.'));
      return;
    }
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      let subheadIdValue = isEditing ? formData.subHeadCode : nextId; // ✅ Keep old ID when editing

      const payload = {
        ...formData,
        subheadName: formData.subheadName,
        subheadId: subheadIdValue, // ✅ correct ID used
        headId: formData.parentHeadId,
        schoolUdise: udiseNo,
      };

      if (isEditing && formData.subHeadCode) {
        await apiService.put(`subheadmaster/${payload.subheadId}`, payload);
        // await apiService.put(`subheadmaster/${payload.subheadId}`, payload);

        showAlert.sweetAlert(t ('subHeadMasterForm.updateSuccessTitle','Success'), t ('subHeadMasterForm.updateSuccessMessage','Sub Head information has been updated.'), "success");
        setSuccess(`${formData.subheadName} ${t ('subHeadMasterForm.updateSuccessToast','Updated successfully!')}`);
      } else {
        const result = await showAlert.confirmBox2(t ('subHeadMasterForm.saveConfirm','Do you want to save the information?'));
        if (!result.isConfirmed) {
          setLoading(false);
          return;
        }
        await apiService.postdata(`subheadmaster/`, payload);
        setSuccess(`"${formData.subheadName}" ${t ('subHeadMasterForm.saveSuccessToast','saved successfully!')}`);
        showAlert.sweetAlert(t ('subHeadMasterForm.updateSuccessTitle','Success'), t ('subHeadMasterForm.saveSuccessMessage','Sub Head information has been saved.'), "success");
      }
      handleClear();
      // fetchSubHeads();
    } catch (err) {
      setError(`${t ('subHeadMasterForm.operationFailed','Operation failed:')} ${err.message}`);
    } finally {
      setLoading(false);
      idIncrement();
    }
  };

  const handleEdit = (subHead) => {
    setIsEditing(true);
    setFormData({
      ...subHead,
      subheadName: subHead.subheadName,
      subheadId: subHead.subHeadCode,
      parentHeadId: subHead.parentHeadId,
    });
    setError(null);
    setSuccess(null);
    window.scrollTo(0, 0);
  };

  const handleClear = () => {
    setFormData(initialFormData);
    setIsEditing(false);
    setError(null);
    setSuccess(null);
  };

  const filteredSubHeadList = subHeadList.filter((sh) => {
    const matchesSearch =
      (sh.subheadName &&
        sh.subheadName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (sh.subHeadCode && String(sh.subHeadCode).includes(searchTerm));

    const matchesParentHead =
      !filterParentHead || String(sh.parentHeadId) === filterParentHead;

    return matchesSearch && matchesParentHead;
  });

  return (
    <div className="container-fluid py-3">
      <div className="row mb-3">
        <div className="col-12">
          <h3>{t ('subHeadMasterForm.pageTitle','Sub Head Master (Ledger Head)')}</h3>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">
                <Link to="/account/dashboard">{t ('subHeadMasterForm.breadcrumbMasters','Masters')}</Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                {t ('subHeadMasterForm.breadcrumbSubHeadMaster','Sub Head Masters')}
              </li>
            </ol>
          </nav>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success" role="alert">
          {success}
        </div>
      )}

      <div className="card mb-4">
        <div className="card-header">
          <h5 className="mb-0">
            {isEditing ? (
              t ('subHeadMasterForm.editSubHead','Edit Sub Head')
            ) : (
              <>
                <ListPlus size={20} className="me-2" /> {t ('subHeadMasterForm.addNewSubHead','Add New Sub Head')}
              </>
            )}
          </h5>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit} noValidate>
            <div className="row g-3">
              <div className="col-md-4">
                <label htmlFor="parentHeadId" className="form-label">
                 {t ('subHeadMasterForm.mainHeadLabel','Main Head')} {mandatoryFields()}
                </label>
                <select
                  id="parentHeadId"
                  name="parentHeadId"
                  className={`form-select ${
                    error && error.includes("मुख्य") ? "is-invalid" : ""
                  }`}
                  value={formData.parentHeadId}
                  onChange={handleInputChange}
                  required
                >
                  <option value=""> {t ('subHeadMasterForm.selectMainHeadOption','-- Select Main Head --')}</option>
                  {parentHeads.map((ph) => (
                    <option key={ph.headId} value={ph.headId}>
                      {ph.headName}
                    </option>
                  ))}
                </select>
                {error && error.includes("मुख्य") && (
                  <div className="invalid-feedback">{error}</div>
                )}
              </div>
              <div className="col-md-4">
                <label htmlFor="subheadName" className="form-label">
                  {t ('subHeadMasterForm.subHeadNameLabel','Sub Head Name')}{mandatoryFields()}
                </label>
                <input
                  type="text"
                  id="subheadName"
                  name="subheadName"
                  className={`form-control ${
                    error && error.includes("नाव") ? "is-invalid" : ""
                  }`}
                  placeholder= {t ('subHeadMasterForm.subHeadNamePlaceholder','Enter Sub Head Name')}
                  value={formData.subheadName}
                  onChange={handleInputChange}
                  maxLength={100}
                  autoFocus
                  required
                />
                {error && error.includes("नाव") && (
                  <div className="invalid-feedback">{error}</div>
                )}
              </div>

              {/* <div className="col-md-4">
                <label htmlFor="subHeadCode" className="form-label">
                  उप-हेड कोड {mandatoryFields()}
                </label>
                <input
                  type="text"
                  id="subHeadCode"
                  name="subHeadCode"
                  className={`form-control ${error && error.includes('कोड') ? 'is-invalid' : ''}`}
                  placeholder="उदाहरणार्थ, 1000"
                  value={formData.subHeadCode}
                  onChange={handleInputChange}
                  maxLength={10}
                  required
                />
                {error && error.includes('कोड') && <div className="invalid-feedback">{error}</div>}
              </div> */}
            </div>
            <div className="row mt-4">
              <div className="col-md-12">
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary me-2"
                >
                  {loading ? (
                    t ('subHeadMasterForm.savingText','Saving')
                  ) : isEditing ? (
                    <>
                      <Edit size={20} className="me-1" /> {t ('subHeadMasterForm.updateButton','Update')}
                    </>
                  ) : (
                    <>
                      <Save size={20} className="me-1" /> {t ('subHeadMasterForm.saveButton','Save')}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleClear}
                >
                  <XCircle size={20} className="me-1" /> {t ('subHeadMasterForm.cancelButton','Cancel')}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Search & filter */}
      <div className="card">
        <div className="card-header">
          <h5> {t ('subHeadMasterForm.subHeadListTitle','Sub Head List')}</h5>
          <div className="row g-2">
            <div className="col-md-4">
              <input
                type="text"
                className="form-control"
                placeholder={t ('subHeadMasterForm.searchPlaceholder','Search Sub Head Name or Code...')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="col-md-4">
              <select
                className="form-select"
                value={filterParentHead}
                onChange={(e) => setFilterParentHead(e.target.value)}
              >
                <option value="">{t ('subHeadMasterForm.filterByMainHeadOption','-- Filter by Main Head --')}</option>
                {parentHeads.map((ph) => (
                  <option key={ph.headId} value={ph.headId}>
                    {ph.headName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="card-body p-0">
          <table className="table table-striped mb-0">
            <thead>
              <tr>
                <th>{t ('subHeadMasterForm.tableSubHeadName','Sub Head Name')}</th>
                <th>{t ('subHeadMasterForm.tableSubHeadCode','Sub Head Code')}</th>
                <th>{t ('subHeadMasterForm.tableMainHead','Main Head')}</th>
                <th>{t ('subHeadMasterForm.tableActions','Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubHeadList.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center">
                    {t ('subHeadMasterForm.noSubHeadsFound','No Sub Heads found.')}
                  </td>
                </tr>
              ) : (
                filteredSubHeadList.map((sh) => (
                  <tr key={sh.id}>
                    <td>{sh.subheadName}</td>
                    <td>{sh.subHeadCode}</td>
                    <td>{sh.parentHeadName}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-info"
                        title={
                          isProtectedSubHead(sh)
                            ? t ('subHeadMasterForm.protectedSubHeadTooltip','This Sub Head cannot be edited')
                            : t ('subHeadMasterForm.editTooltip','Edit')
                        }
                        onClick={() =>
                          !isProtectedSubHead(sh) && handleEdit(sh)
                        }
                        disabled={isProtectedSubHead(sh)}
                        style={{
                          opacity: isProtectedSubHead(sh) ? 0.5 : 1,
                          cursor: isProtectedSubHead(sh)
                            ? "not-allowed"
                            : "pointer",
                        }}
                      >
                        <Edit size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SubHeadMasterForm;
