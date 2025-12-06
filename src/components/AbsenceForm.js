import React, { useState, useEffect } from 'react'
import { Table, Form, Button, Alert } from 'react-bootstrap'
import apiService from '../services/api.service'
import { useLanguage } from '../services/LanguageContext';


const AbsenceForm = ({ udiseNo, selectedClass }) => {
  const [students, setStudents] = useState([])
  const [selectedStudents, setSelectedStudents] = useState([])
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [noStudentsMessage, setNoStudentsMessage] = useState('')
    const { t} = useLanguage();

  
  const now = new Date()
  const day = now.toISOString().split('T')[0]
  const monthnyear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const [formData, setFormData] = useState({
    date: '' || day
  })

  useEffect(() => {
    if (udiseNo && selectedClass) {
      fetchStudents()
    }
  }, [udiseNo, selectedClass, formData.date]) // Added date dependency to refresh when date changes

  const fetchStudents = async () => {
    try {
      setLoading(true)
      setNoStudentsMessage('')
      
      // Get class information
      const res1 = await apiService.getdata(`classteacher/getbyid/${selectedClass}`)
      const standard = res1.data.standardMaster.standard
      
      // Get all students with attendance records for the month
      const response = await apiService.getdata(`api/attendance/by-udise-std-monthnyear/${udiseNo}/${standard}/${monthnyear}`)
      
      if (Array.isArray(response.data)) {
        // Get the day number from the selected date
        const selectedDate = new Date(formData.date)
        const dayNumber = selectedDate.getDate() // Gets the day of the month (1-31)
        const dayKey = `day${dayNumber}` // Creates the key like "day3"
        
        // Filter students who are not already marked as absent for the selected day
        const filtered = response.data.filter(student => {
          // Check if the student has an attendance record for the selected day
          // and if it's not already marked as 'A' (absent)
          return student[dayKey] !== 'A'
        })
        
        setStudents(filtered)
        
        if (filtered.length === 0) {
          setNoStudentsMessage(t ('absenceForm.allMarkedAbsent','All students have already been marked absent for this date.'))
        }
        
        console.log('Filtered students:', filtered)
      }
    } catch (error) {
      console.error("Error fetching students:", error)
      setErrors({ fetch: t ('absenceForm.fetchError','Failed to fetch student information.') })
    } finally {
      setLoading(false)
    }
  }

  const handleStudentSelection = (registerNumber) => {
    setSelectedStudents(prev =>
      prev.includes(registerNumber)
        ? prev.filter(id => id !== registerNumber)
        : [...prev, registerNumber]
    )
  }

  const handleSelectAll = () => {
    if (selectedStudents.length === students.length) {
      setSelectedStudents([])
    } else {
      setSelectedStudents(students.map(student => student.registerNumber))
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prevState => ({
      ...prevState,
      [name]: value
    }))
    
    if (name === 'date') {
      const selectedDate = new Date(value)
      const today = new Date()
      
      if (selectedDate > today) {
        setErrors(prevState => ({ ...prevState, [name]: t ('absenceForm.futureDateError','You can select only today’s or past dates.') }))
        setFormData(prevState => ({
          ...prevState,
          [name]: day
        }))
      } else {
        setErrors(prevState => ({ ...prevState, [name]: '' }))
        // Clear selected students when date changes
        setSelectedStudents([])
      }
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (formData.date === '') {
      setErrors({ date: t ('absenceForm.dateRequired','Date selection is required.') })
      return
    }
    
    if (!selectedClass) {
      setErrors({ class: 'Please select a class' })
      return
    }

    if (selectedStudents.length === 0) {
      setErrors({ students: 'Please select at least one student' })
      return
    }
    
    try {
      setLoading(true)
      const attendanceData = {
        udiseNo,
        studentRegisterId: selectedStudents,
        day: formData.date
      }
      
      await apiService.putData(`api/attendance/mark-absent`, attendanceData)
      alert('👉'+ t ('absenceForm.absenceSaved','Student absence recorded successfully!'))
      setSelectedStudents([])
      fetchStudents() // Refresh the list after submission
    } catch (error) {
      console.error("Error submitting attendance:", error)
      setErrors({ submit: '🔄'+ t ('absenceForm.submitError','Submission incomplete. Please check and try again.') })
    } finally {
      setLoading(false)
    }
  }

  // Helper function to get attendance status for the selected day
  const getAttendanceStatus = (student) => {
    const selectedDate = new Date(formData.date)
    const dayNumber = selectedDate.getDate()
    const dayKey = `day${dayNumber}`
    
    return student[dayKey] || 'N/A'
  }

  return (
    <Form onSubmit={handleSubmit}>
      <div className='d-flex justify-content-between align-items-center mb-3'>
        <h5>🚫 {t ('absenceForm.heading','Absent Students Record')}</h5>
        <div>
          <Form.Group>
            <Form.Label>
              {t ('absenceForm.selectDate','Select Absence Date')}
            </Form.Label>
            <Form.Control
              name='date'
              type='date'
              value={formData.date}
              onChange={handleChange}
              isInvalid={!!errors.date}
            >
            </Form.Control>
            <Form.Control.Feedback type='invalid'>
              {errors.date}
            </Form.Control.Feedback>
          </Form.Group>
        </div>
      </div>
      
      {errors.fetch && <Alert variant="danger">{errors.fetch}</Alert>}
      
      {loading ? (
        <div className="text-center py-4">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">{t ('absenceForm.loadingStudents','Loading student information...')}</p>
        </div>
      ) : noStudentsMessage ? (
        <Alert variant="info">{noStudentsMessage}</Alert>
      ) : students.length > 0 ? (
        <>
          <Table bordered hover responsive className="mt-3 text-center">
            <thead className="table-light">
              <tr>
                <th>
                  <Form.Check
                    type="checkbox"
                    checked={selectedStudents.length === students.length && students.length > 0}
                    onChange={handleSelectAll}
                    label=""
                    disabled={students.length === 0}
                  />
                </th>
                <th>👤 {t ('absenceForm.name','Name')}</th>
                <th>🆔 {t ('absenceForm.registerId','Register ID')}</th>
                <th>📚 {t ('absenceForm.class','Class')}</th>
                <th>{t ('absenceForm.currentStatus','Current Status')}</th>
                <th>{t ('absenceForm.newStatus','New Status')}</th>
              </tr>
            </thead>
            <tbody>
              {students.map(student => {
                const isSelected = selectedStudents.includes(student.registerNumber)
                const currentStatus = getAttendanceStatus(student)
                
                return (
                  <tr key={student.registerNumber}>
                    <td>
                      <Form.Check
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleStudentSelection(student.registerNumber)}
                      />
                    </td>
                    <td>{student.studId.studentName}</td>
                    <td>{student.registerNumber}</td>
                    <td>{student.std || '6A'}</td>
                    <td>
                      {currentStatus === 'P' && <span className="text-success">✅ {t ('absenceForm.present','Present')}</span>}
                      {currentStatus === 'S' && <span className="text-primary">🔵 {t ('absenceForm.sunday','Sunday')}</span>}
                      {currentStatus === 'H' && <span className="text-info">🔷 {t ('absenceForm.holiday','Holiday')}</span>}
                      {currentStatus === 'N/A' && <span className="text-secondary">⚪ {t ('absenceForm.noRecord','No Record')}</span>}
                    </td>
                    <td>
                      {isSelected
                        ? <span className="text-danger fw-bold">❌  {t ('absenceForm.markAbsent','Absent')}</span>
                        : <span className="text-secondary">{t ('absenceForm.noChange','No Change')}</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </Table>

          {errors.students && <div className="text-danger mb-3">{errors.students}</div>}
          {errors.submit && <div className="text-danger mb-3">{errors.submit}</div>}

          <div className="d-flex justify-content-center">
            <Button
              type="submit"
              variant="danger"
              className="px-4 py-2 rounded-pill"
              disabled={loading || !udiseNo || !selectedClass || selectedStudents.length === 0}
            >
              {loading ? t ('absenceForm.processing','Processing...') : t ('absenceForm.submitAbsence','Submit Absence')}
            </Button>
          </div>
        </>
      ) : (
        <Alert variant="warning">
          {t ('absenceForm.noStudents','No students available for this class or all students are already marked absent.')}
        </Alert>
      )}
    </Form>
  )
}

export default AbsenceForm
