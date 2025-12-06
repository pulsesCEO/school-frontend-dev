import React, { useEffect, useState } from 'react';
import apiService from '../services/api.service';
import Swal from 'sweetalert2';
import { useNavigate, useParams } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import Next from './Next';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../services/LanguageContext';


const AddNewAllStudentAcademicYear = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();


    const [formData, setFormData] = useState({
        division: '',
        standardId: '',
        academicYear: ''
    });

    const [studentData, setStudentData] = useState(null);
    const [divisions, setDivisions] = useState([]);
    const [standards, setStandards] = useState([]);
    const [singleTeacher, setSingleTeacher] = useState(null);
    const [classTeacherData, setClassTeacherData] = useState([]);
    const [warning, setWarning] = useState(false);
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const { selectedStudents } = location.state || { selectedStudents: [] };
    console.log(selectedStudents);
    const studentId = selectedStudents[0];

    const schoolUdiseNo = jwtDecode(sessionStorage.getItem('token'))?.udiseNo;

    const calculateAcademicYear = () => {
        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth();

        if (currentMonth >= 5) {
            return `${currentYear}-${String(currentYear + 1).slice(-2)}`;
        }
        return `${currentYear - 1}-${String(currentYear).slice(-2)}`;
    };
    const { t} = useLanguage();

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);

                const [divisionsRes, standardsRes, classTeacherRes, studentRes] = await Promise.all([
                    apiService.getbyid("Division/getbyudise/", schoolUdiseNo),
                    apiService.getbyid("standardmaster/getbyudise/", schoolUdiseNo),
                    apiService.getbyid("classteacher/getbyudise/", schoolUdiseNo),
                    apiService.getbyid("student/", studentId)
                ]);

                setDivisions(divisionsRes.data);
                setStandards(standardsRes.data);
                setClassTeacherData(classTeacherRes.data);
                setStudentData(studentRes.data);

                setFormData(prev => ({
                    ...prev,
                    standardId: studentRes.data?.whichStandardAdmitted?.id || '',
                    academicYear: calculateAcademicYear()
                }));

            } catch (error) {
                console.error("Error fetching data:", error);
                Swal.fire(t('addnew.error','Error!, An error occurred while loading data. Please try again.'),
                 'error');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [id, schoolUdiseNo]);

    

    useEffect(() => {
        if (formData.division && formData.standardId) {
            const filter = classTeacherData.find(ct =>
                ct?.division?.id === parseInt(formData.division) &&
                ct?.standardMaster?.id === parseInt(formData.standardId)
            );
            setSingleTeacher(filter);
            setWarning(!filter);
        } else {
            setSingleTeacher(null);
            setWarning(false);
        }
    }, [formData.division, formData.standardId, classTeacherData]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData({
            ...formData,
            [name]: value
        });

        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.division) {
            newErrors.division = t('addnew.division','Please select a division')
        }
        if (!formData.standardId) {
            newErrors.standardId = t('addnew.std','Please select a std')
        }
        if (!formData.academicYear) {
            newErrors.academicYear = t('addnew.academicyear','Please enter the academic year')
        } else if (!/^\d{4}-\d{2}$/.test(formData.academicYear)) {
            newErrors.academicYear = t('addnew.correctformat','Please enter the academic year in the correct format (e.g. 2025-26)')
        }

        return newErrors;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const validationErrors = validateForm();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        if (warning || !singleTeacher) {
            setErrors({ submit: t('addnew.assignteacher','Please assign a teacher for the class.') });
            return;
        }

        try {
            setLoading(true);

            const payload = {
                ...formData,
                studentIds: selectedStudents,
                schoolUdiseNo,
                classTeacher: singleTeacher?.id
            };

            await apiService.postdata('academic/saveAllData', payload);

            setSubmitted(true);
            Swal.fire({
                title: t('addnew.academicInfo',"The student's academic information was successfully saved!"),
                icon: "success",
                confirmButtonText: t('addnew.ok','OK'),
                allowOutsideClick: false
            }).then(() => {
                navigate('/clerk/AddAcademicNewStudents');
            });

        } catch (error) {
            console.error("Error saving data:", error);
            Swal.fire(t('addnew.errorsave','An error occurred while saving the data. Please try again.'), 'error');
            setErrors({ submit: t('addnew.errorsave','An error occurred while saving the data. Please try again.') });
        } finally {
            setLoading(false);
        }
    };

    if (loading && !studentData) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ height: '100vh' }}>
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">{t('addnew.load','Loading...')}</span>
                </div>
            </div>
        );
    }

    if (!studentData) {
        return (
            <div className="alert alert-danger text-center mt-5">
                {t('addnew.infonotfound','Student information not found. Please try again.')}
            </div>
        );
    }

    return (
        <div className="container py-3">
            <div className="row justify-content-center">
                <div className="col-lg-6">
                    <div className="card shadow-sm border-0 rounded-3">
                        <div className="card-header bg-primary bg-gradient text-white p-3 text-center">
                            <div className="position-absolute top-0 end-0 m-2">
                                <Next classname={'btn bg-danger text-white btn-sm'} path={'/clerk/list'} placeholder={'X'}></Next>
                            </div>
                            <h3 className="mb-0 fw-bold fs-4 heading-font">{t('addnew.updateinfo','Update student academic information')}</h3>
                            {/* <div className="bg-white bg-opacity-10 p-3 mt-3 rounded-3">
                                {studentData?.studentName && (
                                    <div className="student-info">
                                        <div className="d-flex align-items-center justify-content-center">
                                            <h5 className="mb-0 text-white fw-bold">
                                                {studentData?.studentName} {studentData?.fatherName} {studentData?.surName}
                                            </h5>
                                        </div>

                                        {studentData?.whichStandardAdmitted && (
                                            <div className="d-flex justify-content-center mt-2">
                                                <span className="badge bg-light text-primary px-3 py-2 fs-6">
                                                    इयत्ता: {studentData?.whichStandardAdmitted?.standard}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div> */}
                        </div>

                        <div className="card-body p-4">
                            {errors.submit && (
                                <div className="alert alert-danger mb-3">{errors.submit}</div>
                            )}

                            <form onSubmit={handleSubmit} className="fs-6">
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">{t('addnew.std1','Std')}</label>
                                    <input
                                        className="form-control"
                                        value={studentData?.whichStandardAdmitted.standard || ''}
                                        readOnly
                                    />
                                    {/* {errors.standardId && (
                                        <div className="invalid-feedback">{errors.standardId}</div>
                                    )} */}
                                </div>


                                {/* Division Select */}
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">{t('addnew.division1','Division')}</label>
                                    <select
                                        className={`form-select form-select-sm ${errors.division ? 'is-invalid' : ''}`}
                                        name="division"
                                        value={formData.division}
                                        onChange={handleChange}
                                    >
                                        <option value="">{t('addnew.division','Please select a division')}</option>
                                        {divisions.map(division => (
                                            <option key={division.id} value={division.id}>
                                                {division.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.division && (
                                        <div className="invalid-feedback">{errors.division}</div>
                                    )}
                                </div>


                                {/* Teacher Display */}
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">{t('addnew.teacher','Teacher')}</label>
                                    <div className={`form-control form-control-sm ${errors.teacher ? 'is-invalid' : ''}`}>
                                        {singleTeacher ?
                                            `${singleTeacher.staff.fname} ${singleTeacher.staff.fathername} ${singleTeacher.staff.lname}` :
                                            t('addnew.notselectedteacher','Teacher is not selected')}
                                    </div>
                                    {/* {errors.teacher && (
                                        <div className="invalid-feedback">{errors.teacher}</div>
                                    )} */}

                                    {warning && (
                                        <div className='text-danger'>
                                            {t('addnew.notassigned','No teacher has been assigned for this class.')}</div>
                                    )}
                                </div>

                                {/* Academic Year Input */}
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">{t('addnew.year','Academic year')}</label>
                                    <input
                                        className={`form-control ${errors.academicYear ? 'is-invalid' : ''}`}
                                        name='academicYear'
                                        value={formData.academicYear}
                                        placeholder={t('addnew.example','E.g 2025-26')}
                                        readOnly
                                    />
                                    {errors.academicYear && (
                                        <div className="invalid-feedback">{errors.academicYear}</div>
                                    )}
                                </div>

                                <div className="text-center mt-4">
                                    <button type="submit" className="btn btn-primary px-4 py-2 rounded-pill shadow-sm" disabled={!singleTeacher}>
                                       {t('addnew.save','Save')}
                                    </button>
                                </div>

                                {submitted && (
                                    <div className="mt-3 text-success">{t('addnew.savesucess',"The student's academic information was successfully saved!")}</div>
                                )}

                            </form>
                        </div>
                    </div>
                </div>
            </div>
            <div className="card border-0 mt-4 rounded-0" style={{ boxShadow: '0 0 10px rgba(0,0,0,0.1)' }}>
                <div className="card-header bg-primary text-white p-2">
                    <div className="d-flex justify-content-between align-items-center">
                        <h3 className="mb-0 fw-bold fs-6">{t('addnew.classlist','List of classes')}</h3>
                        {/* {!error && ( */}
                        <div className="text-white">
                        {t('addnew.totalclass','Total class')}: {classTeacherData.length}
                        </div>
                        {/* )} */}
                    </div>
                </div>
                <div className="card-body p-0">
                    {classTeacherData.length > 0 ? (
                        <div className="table-responsive">
                            <table className="table table-bordered table-striped mb-0">
                                <thead className="bg-light">
                                    <tr>
                                        <th scope="col" width="5%" className="text-center">{t('addnew.no','No.')}</th>
                                        <th scope="col" width="10%">{t('addnew.std1','Std')}</th>
                                        <th scope="col" width="10%">{t('addnew.division1','Division')}</th>
                                        <th scope="col" width="25%" className="text-center">{t('addnew.classteacher','Name of class teacher')}</th>
                                        {/* <th scope="col" width="25%" className="text-center"> वर्ग शिक्षकाचे आडनाव</th> */}
                                        {/* <th scope="col" width="10%">Status</th> */}
                                        {/* <th scope="col" width="15%" className="text-center">क्रिया</th> */}
                                    </tr>
                                </thead>
                                <tbody>
                                    {classTeacherData.map((classdata, index) => (
                                        <tr key={classdata.id || index}>
                                            <td className="text-center">{index + 1}</td>
                                            <td>{classdata?.standardMaster?.standard || '-'}</td>
                                            <td>{classdata?.division?.name || '-'}</td>
                                            <td>{classdata?.staff?.fname || '-'} {classdata?.staff?.fathername || '_'} {classdata?.staff?.lname}</td>
                                            {/* <td>{classdata?.staff?.lname || '-'}</td> */}
                                            {/* <td><span className={`badge ${classdata.status === 'left' ? 'bg-danger' : 'bg-success'}`}>
                                                                {classdata.status}
                                                            </span></td>      */}
                                            {/* <td className="text-center">
                                                <button
                                                    className="btn btn-sm btn-outline-warning"
                                                    style={{ fontSize: '0.8rem' }}
                                                    onClick={() => { navigate(`/clerk/editclassteacher/${classdata.id}`) }}
                                                >
                                                    वर्गशीक्षक बदला
                                                </button>
                                            </td> */}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>


                    ) : (
                        <div className="text-center py-4 text-muted">

                            {classTeacherData.length === 0 ?
                                t('addnew.notregister','No classes have been registered for this school.'): // No staff registered for this school
                                t('addnew.notfound','No class was found according to the given criteria.') // No results matching search
                            }

                            {/* {classTeacherData.length > 0  && (searchFirstName || searchFatherName || searchSurName) &&
                                "शोध निकषांशी जुळणारे वर्ग नाहीत."
                            } */}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AddNewAllStudentAcademicYear;