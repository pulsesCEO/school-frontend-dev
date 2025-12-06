import React, { useState, useEffect } from 'react';
import { Edit, Trash2, Save, XCircle, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import mandatoryFields from '../../services/mandatoryField';
import apiService from '../../services/api.service';
import { jwtDecode } from 'jwt-decode';
import showAlert from '../../services/alert';
import { FaLock, FaLockOpen } from 'react-icons/fa';
import { useLanguage } from '../../services/LanguageContext';



const initialFormData = {
  id: null,
  headName: '',
  headCode: '',
  headType: 'Assets',
  isSystemDefined: false,
  status: 'Active'
};

const isMarathi = (text) => /^[\u0900-\u097F\u200C\u200D\s.,'"\-!?()]*$/.test(text);
const isNumeric = (text) => /^[0-9]+$/.test(text);

const HeadMasterForm = () => {
  const [formData, setFormData] = useState(initialFormData);
  const [headList, setHeadList] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({
    headName: '',
    headCode: ''
  });
  const [options, setOptions] = useState();
  const [selectedOption, setSelectedOption] = useState('');
  const [bookTypeId, setBookTypeId] = useState(null)
  const [pswrdShow, setPswrdShow] = useState(false)
  const udiseNo = jwtDecode(sessionStorage.getItem('token'))?.udiseNo;

  const [locked, setLocked] = useState(true);
  const [headFormShow, setHeadFormShow] = useState(false);
    const { t} = useLanguage();
  let password;

  const toggleLock = () => {
    setPswrdShow(!pswrdShow)
    setLocked(!locked);
  };

  const handlePasswordInput = (e) => {
    password = e.target.value
  }
  
  const handleSubmitPass = (e) => {
    e.preventDefault()
    if (password === "12345678") {
      setHeadFormShow(true)
    }

    setPswrdShow(false)
  }

  const fetchBooksides = async () => {
    try {
      const response = await apiService.getdata('booksidemaster/');

      // Check if response.data is a valid array
      if (Array.isArray(response.data)) {
        setOptions(response.data);
      } else {
        setOptions([]); // Fallback to empty array if data is not valid
        console.warn("Expected an array, but got:", response.data);
      }

    } catch (error) {
      console.error("Failed to fetch book sides:", error);
      setOptions([]); // Optional: set empty array on error
    }
  };

  useEffect(() => {
    fetchHeads();
    fetchBooksides()
  }, []);

  const fetchHeads = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiService.getdata(`headmaster/`);
      setHeadList(response.data);
    } catch (err) {
      setError(`${t ('headMasterForm.fetchHeadsError','Failed to load Info')} ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    setSelectedOption(parseInt(event.target.value));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let errors = { ...fieldErrors };

    if (name === 'headName') {
      if (!value.trim()) {
        errors.headName = t ('headMasterForm.formNameRequiredError','Head name is required');
      } else if (isMarathi(value)) {
        errors.headName = t ('headMasterForm.formNameInEnglishError','Head name must be in English');
      } else if (headList.some(h => h.head_name.trim().toLowerCase() === value.trim().toLowerCase() && h.headId !== formData.headCode)) {
        errors.headName = t ('headMasterForm.formNameExistError','Head name already exist');
      } else {
        errors.headName = '';
      }
    }

    if (name === 'headCode') {
      console.log(headList)

      if (!value.trim()) {
        errors.headCode = t ('headMasterForm.headCodeRequiredError','Head code is required');
      } else if (!isNumeric(value)) {
        errors.headCode = t ('headMasterForm.headCodeInNumericError','Head code must be numeric');
      } else if (headList.some(h => h.headId === Number(value))) {
        errors.headCode = t ('headMasterForm.headCodeExistError','Head code already exist');
      } else {
        errors.headCode = '';
      }
    }

    setFormData({ ...formData, [name]: value });
    setFieldErrors(errors);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.headName || !formData.headCode) {
      setError(t ('headMasterForm.formDataError','All required fields must be filled out.'));
      return;
    }

    if (fieldErrors.headCode || fieldErrors.headName) {
      setError(t ('headMasterForm.formfieldError','Please correct the incorrect information.'));
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      let selectedObject = [];
      selectedObject = options.find(d => d.booksideId === selectedOption)
      selectedObject = Number(selectedObject.booktypeId.booktypeId)

      const payload = {
        headId: Number(formData.headCode),
        head_name: formData.headName,
        schoolUdise: udiseNo,
        bookTypeMaster: selectedObject,
        bookSideMaster: selectedOption
      };
      console.log(payload)
      if (isEditing && formData.headCode) {
        if (formData.isSystemDefined) {
          setError(t ('headMasterForm.editHeadError','The system defined head cannot be changed.'));
          setLoading(false);
          return;
        }

        await apiService.put(`headmaster/${payload.headId}`, payload);
        setSuccess(`"${formData.headName}" ${t ('headMasterForm.editHeadSuccess','Updated Successfully.')}`);
        showAlert.sweetAlert(t ('headMasterForm.editHeadSuccessAlertHeading','Success'), t ('headMasterForm.editHeadSuccessAlertBody','Head info updated successfully.'), "success");
      } else {
        const result = await showAlert.confirmBox(t ('headMasterForm.editHeadAlertConform','Do you want to save the information?'));
        if (result.isConfirmed) {
          await apiService.postdata('headmaster/', payload);
          setSuccess(`"${formData.headName}" ${t ('headMasterForm.editHeadAlertSaveSuccess','Saved successfully.')}`);
          showAlert.sweetAlert(t ('headMasterForm.editHeadAlertSaveSuccessHeading','Success.'), t ('headMasterForm.editHeadAlertSaveSuccessBody','Head information saved.'), "success");
        } else {
          setLoading(false);
          return;
        }
      }

      handleClear();
      fetchHeads();
    } catch (err) {
      setError(`${t ('headMasterForm.editHeadError2','Error')} ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (head) => {
    setIsEditing(true);
    setFormData({
      id: head.id,
      headName: head.headName,
      headCode: head.headId,
      isSystemDefined: head.isSystemDefined
    });
    setError(null);
    setSuccess(null);
  };

  const handleDelete = async (headId, headName) => {
    if (window.confirm(`"${headName}" ${t ('headMasterForm.deleteHeadAlert','Do you want to remove the head? This may affect other data.')}`)) {
      setLoading(true);
      setError(null);
      setSuccess(null);
      try {
        await apiService.deleteById(`headmaster/${headId}`);
        setSuccess(`"${headName}" ${t ('headMasterForm.deleteHeadSuccess','Delete successfully.')}`);
        fetchHeads();
      } catch (err) {
        setError(`${t ('headMasterForm.deleteHeadError','Could not delete:')} ${err.message}`);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleClear = () => {
    setFormData(initialFormData);
    setIsEditing(false);
    setError(null);
    setSuccess(null);
    setFieldErrors({ headName: '', headCode: '' });
  };

  return (
    <div className="container-fluid py-3">
      <div className="row mb-3">
        <div className="col-12">
          <h3>{t ('headMasterForm.pageHeading','Head Master')}</h3>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">
              <li className="breadcrumb-item"><Link to="/account/dashboard">{t ('headMasterForm.pageLink','Master')}</Link></li>
              <li className="breadcrumb-item active" aria-current="page">{t ('headMasterForm.pageLinkActive','Head Master')}</li>
            </ol>
          </nav>
        </div>

      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card mb-4">
        <div className="card-header d-flex justify-content-between align-items-center">
          <h5 className="mb-0">
            {isEditing ? t ('headMasterForm.editingState','Edit the head') : (
              <>
                <Layers size={20} className="me-2" /> {t ('headMasterForm.AddNewHead','Add a new head')}
              </>
            )}
          </h5>

          {pswrdShow &&

            <div>
              <form onSubmit={handleSubmitPass}>
                <div className='d-flex g-3'>
                  <input
                    type="password"
                    id="unlockPassword"
                    name="unlockPassword"
                    placeholder={t ('headMasterForm.passwordPlaceholder','Enter the password')}
                    className='form-control'
                    value={password}
                    style={{ width: "180px", height: "30px" }}
                    onChange={handlePasswordInput}
                  />
                  <button className='sm-button rounded bg-primary text-white' type='submit'> Show </button>
                </div>
              </form>
            </div>
          }

          <span
            className={`lock-icon ${locked ? 'locked' : 'unlocked'}`}
            onClick={toggleLock}
            role="button"
            aria-label="Toggle Lock"
          >
            {locked ? <FaLock size={20} /> : <FaLockOpen size={20} />}
          </span>
        </div>
        {
          headFormShow && <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="row g-3 mb-3">
                <div className="col-md-5">
                  <label htmlFor="headCode" className="form-label">{t ('headMasterForm.AddHeadCode','Head Code')} {mandatoryFields()}</label>
                  <input
                    type="text"
                    id="headCode"
                    name="headCode"
                    className={`form-control ${fieldErrors.headCode ? 'is-invalid' : ''}`}
                    value={formData.headCode}
                    onChange={handleInputChange}
                    placeholder={t ('headMasterForm.AddHeadCodePlaceholder','Ex. 1001')}
                    required
                    disabled={isEditing && formData.isSystemDefined}
                  />
                  {fieldErrors.headCode && <div className="invalid-feedback">{fieldErrors.headCode}</div>}
                </div>
                <div className="col-md-5">
                  <label htmlFor="headName" className="form-label">{t ('headMasterForm.headNameLabel','Main Head Name')} {mandatoryFields()}</label>
                  <input
                    type="text"
                    id="headName"
                    name="headName"
                    className={`form-control ${fieldErrors.headName ? 'is-invalid' : ''}`}
                    value={formData.headName}
                    onChange={handleInputChange}
                    placeholder={t ('headMasterForm.headNamePlaceHolder','Eg. Assets, Liabilities')}
                    required
                    disabled={isEditing && formData.isSystemDefined}
                  />
                  {fieldErrors.headName && <div className="invalid-feedback">{fieldErrors.headName}</div>}
                </div>
              </div>
              <div className="row g-3 mb-3">
                <div >
                  <div className="d-flex flex-wrap gap-3">
                    {Array.isArray(options) && options.map((option) => (
                      <div key={option.booksideId} className="form-check form-check-inline">
                        <input
                          className="form-check-input"
                          type="radio"
                          name="radioGroup"
                          id={`radio-${option.booksideId}`}
                          value={option.booksideId}
                          checked={selectedOption === option.booksideId}
                          onChange={handleChange}
                        />
                        <label className="form-check-label" htmlFor={`radio-${option.booksideId}`}>
                          {option.booksideName}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="d-flex gap-2">
                {!(isEditing && formData.isSystemDefined) && (
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    <Save size={16} className="me-1" />
                    {loading ? (isEditing ? t ('headMasterForm.saveButtonUpdate','Updating...') : t ('headMasterForm.saveButtonSave','Saving...')) : (isEditing ? t ('headMasterForm.saveButtonConfirmUpdate','Update') : t ('headMasterForm.saveButtonConfirmSave','Save') )}
                  </button>
                )}
                <button type="button" className="btn btn-secondary" onClick={handleClear} disabled={loading}>
                  <XCircle size={16} className="me-1" />
                  {isEditing ? t ('headMasterForm.closeButtonConfirmCancel','Cancel edit')  : t ('headMasterForm.closeButtonConfirmClean','Empty the form.') }
                </button>
              </div>
              {isEditing && formData.isSystemDefined && <p className="mt-2 text-muted"><small>{t ('headMasterForm.editHeadError','The system defined head cannot be changed.')}</small></p>}
            </form>
          </div>

        }
      </div>
      <div className="card">
        <div className="card-header"><h5>{t ('headMasterForm.tableHead','Known Head')}</h5></div>
        <div className="card-body p-0">
          {loading && headList.length === 0 ? <div className="text-center p-3"><div className="spinner-border spinner-border-sm"></div> {t ('headMasterForm.loader','Loading...')}</div> :
            headList.length === 0 ? <p className="p-3 text-center text-muted">{t ('headMasterForm.loadermsg','No Data Found!')}</p> :
              (
                <div className="table-responsive">
                  <table className="table table-hover table-striped mb-0">
                    <thead>
                      <tr>
                        <th>{t ('headMasterForm.tableHeadName','Head')}</th>
                        <th>{t ('headMasterForm.tableHeadCode','Head Code')}</th>
                        <th>{t ('headMasterForm.tableHeadAction','Action')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {headList.map(head => (
                        <tr key={head.id}>
                          <td>{head.headName}</td>
                          <td>{head.headId || '-'}</td>
                          <td>
                            <div className="btn-group btn-group-sm">
                              <button className="btn btn-outline-primary" onClick={() => handleEdit(head)} title={t ('headMasterForm.editButtonTitle','Edit')}><Edit size={14} /></button>
                              {!head.isSystemDefined && (
                                <button className="btn btn-outline-danger" onClick={() => handleDelete(head.headId, head.headName)} title={t ('headMasterForm.deleteButtonTitle','Delete')}><Trash2 size={14} /></button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
        </div>
      </div>

      <div className="alert alert-info mt-3 small">
        <strong>{t ('headMasterForm.notehead','Note:')}</strong>{t ('headMasterForm.noteBody',`The main accounting head is a broad category. Sub-heads should be created later (e.g. ''Cash'', ''Tuition Fees'').`)}
      </div>
    </div>
  );
};

export default HeadMasterForm;
