import React, { useState, useEffect } from "react";
import {  useLanguage } from '../../services/LanguageContext';

import {
  Plus,
  DollarSign,
  CreditCard,
  Building,
  FileText,
  TrendingUp,
  Settings,
} from "lucide-react";
import { Link } from "react-router-dom";
import apiService from "../../services/api.service";
import { jwtDecode } from "jwt-decode";



const Dashboard = () => {
  const [creditAmount, setCreditAmount] = useState(0);
  const [debitAmount, setDebitAmount] = useState(0);
  const udiseNo = jwtDecode(sessionStorage.getItem("token")).udiseNo;
  const { t} = useLanguage();

  

  useEffect(() => {
    const fetchSumofCrDr = async () => {
      const response = await apiService.getdata(`openingbal/sum/${udiseNo}`);
      setCreditAmount(response.data.totalCr);
      setDebitAmount(response.data.totalDr);
    };
    

    fetchSumofCrDr();
  }, [creditAmount, debitAmount]);

  const quickActions = [
    {
      to: "cash-receipt",
      icon: <DollarSign size={20} />,
      text: t('accountdash.crecashrecp','Create a cash receipt'),
      color: "text-primary",
      bgColor: "bg-primary-subtle",
    },
    {
      to: "cash-payment",
      icon: <DollarSign size={20} />,
      text: t('accountdash.prepcashpay','Prepare a cash payment'),
      color: "text-success",
      bgColor: "bg-success-subtle",
    },
    {
      to: "bank-receipt",
      icon: <Building size={20} />,
      text: t('accountdash.prepbankrecp','Prepare a bank receipt'),
      color: "text-info",
      bgColor: "bg-info-subtle",
    },
    {
      to: "bank-payment",
      icon: <Building size={20} />,
      text: t('accountdash.prepbankpay','Prepare a bank payment'),
      color: "text-warning",
      bgColor: "bg-warning-subtle",
    },
    {
      to: "contra-payment",
      icon: <CreditCard size={20} />,
      text: t('accountdash.createcontrapay','Create a contra payment'),
      color: "text-danger",
      bgColor: "bg-danger-subtle",
    },
    {
      to: "journal",
      icon: <FileText size={20} />,
      text: t('accountdash.journalvoucher','Create journal vouchers'),
      color: "text-info",
      bgColor: "bg-info-subtle",
    },
    {
      to: "expense",
      icon: <TrendingUp size={20} />,
      text: t('accountdash.recordexpenses','Record the expenses'),
      color: "text-purple",
      bgColor: "bg-light",
    },
  ];

  return (
    <div className="container-fluid bg-light min-vh-100 py-4">
      <div className="container">
        {/* Header */}
        <div className="row mb-4">
          <div className="col-12">
            <div className="d-flex align-items-center justify-content-between flex-wrap">
              <div>
                <h1 className="display-6 fw-bold text-primary mb-2">
                  <i className="bi bi-speedometer2 me-2"></i>
                  {t('accountdash.accountingdashboard','Accounting dashboard')}
                </h1>
                <p className="lead text-muted mb-0">{t('accountdash.schoolsystem','School Management System')}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Balance Status */}
        <div className="row mb-4">
          <div className="col-12">
            {creditAmount === debitAmount &&
            creditAmount > 0 &&
            debitAmount > 0 ? (
              <div
                className="alert alert-success d-flex align-items-center shadow-sm border-0"
                role="alert"
              >
                <div className="alert-icon me-3">
                  <i className="bi bi-check-circle-fill fs-4"></i>
                </div>
                <div className="flex-grow-1">
                  <h6 className="alert-heading mb-1">{t('accountdash.balancedacc','The account is balanced')}</h6>
                  <small className="mb-0">
                    {t('accountdash.credit','Credit')}: ₹{creditAmount.toLocaleString("en-IN")} | {t('accountdash.debit','Debit')}: ₹
                    {debitAmount.toLocaleString("en-IN")}
                  </small>
                </div>
              </div>
            ) : (
              <div
                className="alert alert-warning d-flex align-items-center shadow-sm border-0"
                role="alert"
              >
                <div className="alert-icon me-3">
                  <i className="bi bi-exclamation-triangle-fill fs-4"></i>
                </div>
                <div className="flex-grow-1">
                  <h6 className="alert-heading mb-1">{t('accountdash.essitialbal','Balance is essential')}</h6>
                  <small className="mb-0">
                    {t('accountdash.cred&deb','Please balance the credit and debit amounts.')}
                  </small>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="row">
          <div className="col-12">
            <div className="card shadow-sm border-0 h-100">
              <div className="card-header bg-white border-bottom">
                <div className="d-flex align-items-center justify-content-between">
                  <h5 className="card-title mb-0 d-flex align-items-center">
                    <i className="bi bi-lightning-charge-fill text-warning me-2"></i>
                  {t('accountdash.fastaction','Fast action')}
                  </h5>
                  <span className="badge bg-light text-dark">
                    {creditAmount === debitAmount &&
                    creditAmount > 0 &&
                    debitAmount > 0
                      ? "Ready"
                      : "Locked"}
                  </span>
                </div>
              </div>

              <div className="card-body p-4">
                {creditAmount === debitAmount &&
                creditAmount > 0 &&
                debitAmount > 0 ? (
                  <div className="row g-3">
                    {quickActions.map((action, index) => (
                      <div key={index} className="col-12 col-sm-6 col-lg-4">
                        <Link to={action.to} className="text-decoration-none">
                          <div className="card h-100 border-0 shadow-sm action-card position-relative overflow-hidden">
                            <div className="card-body d-flex align-items-center p-3">
                              <div
                                className={`rounded-circle p-2 me-3 ${action.bgColor}`}
                              >
                                <span className={action.color}>
                                  {action.icon}
                                </span>
                              </div>
                              <div className="flex-grow-1">
                                <h6 className="card-title mb-0 text-dark">
                                  {action.text}
                                </h6>
                              </div>
                              <div className="ms-2">
                                <i className="bi bi-arrow-right text-muted"></i>
                              </div>
                            </div>
                            <div className="position-absolute top-0 end-0 w-100 h-100 opacity-0 bg-primary transition-opacity"></div>
                          </div>
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div>{t('accountdash.cred&deb1','Please balance the credit and debit amounts first')}</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .action-card {
          transition: all 0.3s ease;
          cursor: pointer;
        }

        .action-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15) !important;
        }

        .action-card:hover .position-absolute {
          opacity: 0.05;
        }

        .transition-opacity {
          transition: opacity 0.3s ease;
        }

        .text-purple {
          color: #6f42c1 !important;
        }

        .bg-primary-subtle {
          background-color: rgba(13, 110, 253, 0.1) !important;
        }

        .bg-success-subtle {
          background-color: rgba(25, 135, 84, 0.1) !important;
        }

        .bg-info-subtle {
          background-color: rgba(13, 202, 240, 0.1) !important;
        }

        .bg-warning-subtle {
          background-color: rgba(255, 193, 7, 0.1) !important;
        }

        .bg-danger-subtle {
          background-color: rgba(220, 53, 69, 0.1) !important;
        }

        @media (max-width: 576px) {
          .display-6 {
            font-size: 1.75rem;
          }

          .lead {
            font-size: 1rem;
          }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;
