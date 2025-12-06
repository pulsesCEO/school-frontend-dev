import React, { useEffect, useState } from 'react';
import apiService from '../../services/api.service';
import Next from '../Next';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { Edit, Trash2 } from 'lucide-react';
import {  useLanguage } from '../../services/LanguageContext';


function AccountTypeMasterForm() {
    const [accountType, setAccountType] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [allAccountType, setAllAccountType] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    
    const role = jwtDecode(sessionStorage.getItem('token'))?.role.toLowerCase();
    const udiseNo = jwtDecode(sessionStorage.getItem('token'))?.udiseNo;
    const navigate = useNavigate();

    function isOnlyMarathi(input) {
        const marathiRegex = /^[\u0900-\u097F\s.,'_-]+$/;
        return marathiRegex.test(input);
    }
    const { t} = useLanguage();
    

    // Fetch all account types
    const fetchAccountTypes = async () => {
        setIsLoading(true);
        try {
            const response = await apiService.getdata(`accounttype/byudiseno/${udiseNo}`);
            setAllAccountType(response.data);
            console.log(response.data);
            
        } catch (error) {
            console.error("Error fetching accounttypes:", error);
            Swal.fire(t('acctypemaster.error','"Error!", There was a problem loading the data.'), 'error');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchAccountTypes();
    }, []);

    const handleChange = (e) => {
        const { value } = e.target;
        setAccountType(value);

        const newError = {};
        // Clear previous error if user is typing
        if (errors.accountType) {
            setErrors(prev => ({ ...prev, accountType: null }));
        }

        // Check for duplicates (exclude current editing item)
        const isDuplicate = allAccountType.some((item) =>
            item.name.trim().toLowerCase() === value.toLowerCase() && 
            item.accountTypeId !== editingId
        );
        
        if (isDuplicate) {
            newError.accountType = t('acctypemaster.accountexists','This account type already exists.')
        }

        if (value && !isOnlyMarathi(value)) {
            newError.accountType = t('acctypemaster.marathi','Please use Marathi language only. To change language, press windows key + spacebar.')
        }

        setErrors(newError);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const trimmedAccountType = accountType.trim();
        let validationErrors = {};

        if (!trimmedAccountType) {
            validationErrors.accountType = t('acctypemaster.acctypename','Account type name is required')
        } else {
            const isDuplicate = allAccountType.some((item) =>
                item.name.trim().toLowerCase() === trimmedAccountType.toLowerCase() && 
                item.accountTypeId !== editingId
            );
            if (isDuplicate) {
                validationErrors.accountType = t('acctypemaster.accountexists','This account type already exists.')
            }
        }

        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        const isEditing = editingId !== null;
        const title = isEditing ? t('acctypemaster.accupdate','Want to update account type?') : t('acctypemaster.saveacctype','Do you want to save the account type?')
        
        const result = await Swal.fire({
            title: title,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: isEditing ? t('acctypemaster.update','Update') : t('acctypemaster.save','Save'),
            cancelButtonText: t('acctypemaster.cancel','Cancel')
        });

        if (result.isConfirmed || result.isDenied) {
            try {
                const accountDto={ name: trimmedAccountType, udiseNo }
                if (isEditing) {
                    await apiService.put(`accounttype/edit/${editingId}`, accountDto);
                    await Swal.fire(t('acctypemaster.saveupdate',"'Success!', 'Account type updated.'"), 'success');
                } else {
                    await apiService.postdata("accounttype/", accountDto).then(()=>{

                        Swal.fire(t('acctypemaster.savesucess',"'Success!', 'Account type saved.' "), 'success');
                    }).catch((error)=>{Swal.fire(t('acctypemaster.saveerror',"'Error!', 'Failed to save account type.' "), 'error');})
                }

                setTimeout(() => setSubmitted(false), 1500);
                setSubmitted(true);
                resetForm();
                await fetchAccountTypes();

                if (result.isDenied) {
                    navigate('/developer/district');
                }

            } catch (error) {
                console.error("Error:", error);
                Swal.fire(t('acctypemaster.saveerrordata',"'Error!', 'There was a problem saving the data.' "), 'error');
            }
        }
    };

    const handleEdit = (item) => {
        setAccountType(item.name);
        setEditingId(item.accountTypeId);
        setShowForm(true);
        setErrors({});
    };

    const handleDelete = async (id, accountTypeName) => {
        const result = await Swal.fire({
            title: t('acctypemaster.sure','Are you sure'),
            text: t('acctypemaster.permanetdelete', `Do you want to permanently remove the account type "${accountTypeName}"?`),
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: t('acctypemaster.removeit','Yes, remove it!'),
            cancelButtonText: t('acctypemaster.cancel','Cancel')
        });

        if (result.isConfirmed) {
            try {
                await apiService.deletedata(`accounttype/${id}`);
                await Swal.fire(t('acctypemaster.removesucess',"'Removed!', 'The account type was successfully removed."), 'success');
                await fetchAccountTypes();
            } catch (error) {
                console.error("Error deleting account type:", error);
                Swal.fire(t('acctypemaster.removerror'," 'Error!', 'There was a problem removing the account type.'"), 'error');
            }
        }
    };

    const resetForm = () => {
        setAccountType('');
        setEditingId(null);
        setErrors({});
        setShowForm(false);
    };

    const handleAddNew = () => {
        resetForm();
        setShowForm(true);
    };

    return (
        <div className="container py-3">
            <div className="row justify-content-center">
                <div className="col-lg-10">
                    <div className="card shadow-sm border-0 rounded-3">
                        <div className="card-header bg-primary bg-gradient text-white p-3 text-center position-relative">
                            <div className="position-absolute top-0 end-0 m-2">
                                <Next classname={'btn bg-danger text-white btn-sm'} path={`/${role}`} placeholder={'X'}></Next>
                            </div>
                            <h3 className="mb-0 fw-bold fs-4 heading-font">{t('acctypemaster.acctypemaster','Account Type Master')}</h3>
                        </div>

                        <div className="card-body p-4">
                            {/* Add New Button */}
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <h5 className="mb-0">{t('acctypemaster.acctypelist','List of account types')}</h5>
                                <button 
                                    className="btn btn-success btn-sm"
                                    onClick={handleAddNew}
                                >
                                    <i className="fas fa-plus me-1"></i>{t('acctypemaster.addnew','Add new')}
                                </button>
                            </div>

                            {/* Form Section */}
                            {showForm && (
                                <div className="card mb-4 border-secondary">
                                    <div className="card-header bg-light">
                                        <h6 className="mb-0">
                                            {editingId ? t('acctypemaster.edit','Edit account type') : t('acctypemaster.addnewacctype','Add a new account type')}
                                        </h6>
                                    </div>
                                    <div className="card-body">
                                        <form onSubmit={handleSubmit} className="fs-6">
                                            <div className="row">
                                                <div className="col-md-8">
                                                    <label className="form-label fw-semibold">{t('acctypemaster.acctype','Account type')}</label>
                                                    <input
                                                        type="text"
                                                        name="accountType"
                                                        className={`form-control form-control-sm ${errors.accountType ? 'is-invalid' : ''}`}
                                                        value={accountType}
                                                        onChange={handleChange}
                                                        placeholder= {t('acctypemaster.acctypexample','Eg. Savings account')}
                                                    />
                                                    {errors.accountType && (
                                                        <div className="invalid-feedback">
                                                            {errors.accountType}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="col-md-4 d-flex align-items-end">
                                                    <button type="submit" className="btn btn-success btn-sm me-2">
                                                        {editingId ? t('acctypemaster.update','Update') : t('acctypemaster.save','Save')}
                                                    </button>
                                                    <button 
                                                        type="button" 
                                                        className="btn btn-secondary btn-sm"
                                                        onClick={resetForm}
                                                    >
                                                        {t('acctypemaster.cancel','Cancel')}
                                                    </button>
                                                </div>
                                            </div>
                                            {submitted && (
                                                <div className="mt-3 alert alert-success">
                                                    
                                                    {t('acctypemaster.sucessfully','Account type successfully')}
                                                     {editingId ? t('acctypemaster.update','Update') : t('acctypemaster.save','Save')} {t('acctypemaster.done','done!')}
                                                </div>
                                            )}
                                        </form>
                                    </div>
                                </div>
                            )}

                            {/* List Section */}
                            <div className="card">
                                <div className="card-body">
                                    {isLoading ? (
                                        <div className="text-center py-4">
                                            <div className="spinner-border text-primary" role="status">
                                                <span className="visually-hidden">{t('acctypemaster.loading','Loading...')}</span>
                                            </div>
                                        </div>
                                    ) : allAccountType.length === 0 ? (
                                        <div className="text-center py-4 text-muted">
                                            <p>{t('acctypemaster.accnotfound','No account type found.')}</p>
                                        </div>
                                    ) : (
                                        <div className="table-responsive">
                                            <table className="table table-hover table-striped">
                                                <thead className="table-dark">
                                                    <tr>
                                                        <th scope="col">#</th>
                                                        <th scope="col">{t('acctypemaster.acctype','Account type')}</th>
                                                        <th scope="col" className="text-center">{t('acctypemaster.action','Action')}</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {allAccountType.map((item, index) => (
                                                        <tr key={item.accountTypeId}>
                                                            <th scope="row">{index + 1}</th>
                                                            <td>{item.name}</td>
                                                            <td className="text-center">
                                                                <button
                                                                    className="btn btn-outline-primary btn-sm me-2"
                                                                    onClick={() => handleEdit(item)}
                                                                    title={t('acctypemaster.edit1','Edit')}
                                                                >
                                                                    <Edit size={16} />
                                                                </button>
                                                                <button
                                                                    className="btn btn-outline-danger btn-sm"
                                                                    onClick={() => handleDelete(item.accountTypeId, item.name)}
                                                                    title={t('acctypemaster.delete','Delete')}
                                                                >
                                                                    <Trash2 size={16} />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Navigation */}
                           
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AccountTypeMasterForm;
