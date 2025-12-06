import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom';
import apiService from '../services/api.service';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import { decodeId, encodeId } from '../utils/idEncoder';
import { useLanguage } from '../services/LanguageContext';

function ReportsShows() {
    const { id:encodedId } = useParams();
    const id = decodeId(encodedId)
    const navigate = useNavigate();

    const udise = jwtDecode(sessionStorage.getItem('token'))?.udiseNo;
    const [result, setResult] = useState({
        studentName: '',
        fatherName: '',
        surName: '',
        studentId: '',
        registerNumber: ''
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [academicData, setAcademicData] = useState({
        standard: { standard: '' },
        division: { name: '' }
    });
     const { t} = useLanguage();

    useEffect(() => {
        const fetchStudentData = async () => {
            try {
                // setLoading(true);
                // await new Promise(resolve => setTimeout(resolve, 800));

                const response = await apiService.getbyid("student/", id);
                if (response?.data) {
                    setResult(response.data);
                }
                setLoading(false);
            } catch (err) {
                setError(t('report.loadinfo','There was a problem loading the student information. Please try again.'));
                setLoading(false);
            }
        };

        const fetchAcademicData = async () => {
            try {
                const response = await axios.get(`${apiService.url}academic/student-school`, {
                    params: {
                        studentId: id,
                        schoolUdiseNo: udise
                    },
                    headers: {
                        "Authorization": `Bearer ${sessionStorage.getItem('token')}`
                    }
                });
                if (response?.data) {
                    setAcademicData(response.data);
                    console.log(response.data);
                }
            } catch (error) {
                console.error("Error fetching academic data:", error);
            }
        };

        fetchStudentData();
        fetchAcademicData();
    }, [id, udise]);

    const handleReportClick = async (reportType) => {
        if (reportType === "lc-old") {
            try {
                const lcDataResponse = await apiService.getbyid(`leavinginfo/getbystudentId/${id}/udise/`, udise);

                // Check if the response data exists and has the newlcprinted property
                if (lcDataResponse.data && lcDataResponse.data.newlcprinted === true) {
                    alert(t('report.newformat','You have registered as a school leaver in the new format.'));
                    return; // Exit the function early
                }

                // Check if data exists in leavinginfo
                const dataCheckResponse = await apiService.getbyid(`leavinginfo/checkingisdatapresent/${id}/udise/`, udise);

                if (dataCheckResponse.data === true) {
                    navigate(`/clerk/reports/download/${encodeId(id)}`);
                } else {
                    navigate(`/clerk/reports/${reportType}/${encodeId(id)}`);
                }
            } catch (error) {
                console.error("Error while checking LC data:", error);
                navigate(`/clerk/reports/${reportType}/${encodeId(id)}`);
            }
        }
        else if (reportType === "lc-new") {
            try {
                const lcDataResponse = await apiService.getbyid(`leavinginfo/getbystudentId/${id}/udise/`, udise);

                // Check if the response data exists and has the printed property
                if (lcDataResponse.data && lcDataResponse.data.printed === true) {
                    alert(t('report.oldformat','You have registered as a school leaver in the old format.'));
                    return; // Exit the function early
                }

                // Check if data exists in leavinginfo
                const dataCheckResponse = await apiService.getbyid(`leavinginfo/checkingisdatapresent/${id}/udise/`, udise);

                if (dataCheckResponse.data === true) {
                    navigate(`/clerk/reports/lcnewdownload/${encodeId(id)}`);
                } else {
                    navigate(`/clerk/reports/${reportType}/${encodeId(id)}`);
                }
            } catch (error) {
                console.error("Error while checking LC data:", error);
                navigate(`/clerk/reports/${reportType}/${encodeId(id)}`);
            }
        }
        else if (reportType === "bonafide") {
            navigate(`/clerk/reports/bonfide/${encodeId(id)}`);
        }
        else if (reportType === "attendance") {
            navigate(`/clerk/reports/prsenty/${encodeId(id)}`);
        }
        else {
            navigate(`/clerk/reports/${reportType}/${encodeId(id)}`);
        }
    };


    const reportOptions = [
        { name: 'lc-old', title: t('report.oldformat1','School Leaving Certificate (Old Format)'), icon: '📄' },
        { name: 'lc-new', title: t('report.newformat1','School Leaving Certificate (New Format)'), icon: '📝' },
        { name: 'bonafide', title: t('report.bonafied','Bonafide certificate'), icon: '🏛️' },
        { name: 'attendance', title: t('report.attendance','75% attendance certificate'), icon: '📊' }
    ];

    if (loading) {
        return (
            <div className="container d-flex align-items-center justify-content-center min-vh-100 bg-light">
                <div className="p-4 text-primary fs-4">
                    <div className="spinner-border text-primary me-2" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    विद्यार्थी माहिती लोड होत आहे...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container d-flex align-items-center justify-content-center min-vh-100 bg-light">
                <div className="alert alert-danger">
                    <i className="bi bi-exclamation-triangle-fill me-2"></i>
                    {error}
                </div>
            </div>
        );
    }

    return (
        <div className="container-fluid py-4 min-vh-100">
            <div className="container">
                {/* Student Info Card */}
                <div className="card shadow mb-4">
                    <div className="card-header bg-primary text-white">
                        <h4 className="mb-0">{t('report.studinfo','Student Information')}</h4> 
                    </div>
                    <div className="card-body">
                        <div className="row g-3"> 
                            <div className="col-md-6">
                                <div className="p-3 bg-light rounded">
                                    <span className="fw-bold text-primary d-inline-block w-25">{t('report.name','Name:')}</span>
                                    <span>{result.studentName} {result.fatherName} {result.surName}</span>
                                </div>
                            </div>
                            <div className="col-md-6">
                                <div className="p-3 bg-light rounded">
                                    <span className="fw-bold text-primary d-inline-block w-25">{t('report.class','Class:')}</span>
                                    <span>
                                        {academicData?.standard?.standard || t('report.noinfo','No information')}
                                        {academicData?.division?.name ? ` ${academicData.division.name}` : ''}
                                    </span>
                                </div>
                            </div>
                            <div className="col-md-6">
                                <div className="p-3 bg-light rounded">
                                    <span className="fw-bold text-primary d-inline-block w-25">{t('report.studId','Student ID:')}</span>
                                    <span>{result.studentId || t('report.noinfo','No information')}</span>
                                </div>
                            </div>
                            <div className="col-md-6">
                                <div className="p-3 bg-light rounded">
                                    <span className="fw-bold text-primary d-inline-block w-25">{t('report.registerNo','Registration No:')}</span>
                                    <span>{result.registerNumber || t('report.noinfo','No information')}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Reports List */}
                <div className="card shadow">
                    <div className="card-header bg-primary text-white">
                        <h4 className="mb-0">{t('report.avaibleReports','Reports available')}</h4>
                    </div>
                    <div className="card-body">
                        <p className="text-muted mb-4">{t('report.selectreport','Select the report to create for this student.')}</p>

                        <div className="row g-4">
                            {reportOptions.map((report) => (
                                <div className="col-md-6 col-lg-4" key={report.name}>
                                    <div
                                        onClick={() => handleReportClick(report.name)}
                                        className="card bg-primary text-white h-100 shadow report-card"
                                        style={{
                                            cursor: 'pointer',
                                            transition: 'all 0.3s ease'
                                        }}
                                        onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.03)'}
                                        onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                                    >
                                        <div className="card-body d-flex align-items-center">
                                            <div className="fs-1 me-3">{report.icon}</div>
                                            <div>
                                                <h5 className="card-title mb-1">{report.title}</h5>
                                                <p className="card-text small opacity-75">{t('report.click','Click Create')}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ReportsShows;
