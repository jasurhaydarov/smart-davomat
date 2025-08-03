"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Users, UserCheck, Clock, Calendar, Fingerprint, Plus } from "lucide-react"

interface Employee {
  id: string
  name: string
  position: string
  fingerprintId: string
}

interface AttendanceRecord {
  id: string
  employeeId: string
  date: string
  checkIn?: string
  checkOut?: string
  status: "on-time" | "late" | "very-late" | "absent"
  lateReason?: string
  earlyLeaveReason?: string
  hoursWorked: number
}

const WORK_START_TIME = "08:30"
const WORK_END_TIME = "17:00"
const LATE_THRESHOLD = 30 // minutes

export default function SmartDavomat() {
  const [employees, setEmployees] = useState<Employee[]>([
    { id: "1", name: "Alisher Karimov", position: "Dasturchi", fingerprintId: "FP001" },
    { id: "2", name: "Malika Tosheva", position: "Dizayner", fingerprintId: "FP002" },
    { id: "3", name: "Bobur Rahimov", position: "Menejer", fingerprintId: "FP003" },
    { id: "4", name: "Nilufar Saidova", position: "Hisobchi", fingerprintId: "FP004" },
  ])

  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([])
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
  const [reasonDialog, setReasonDialog] = useState(false)
  const [reasonType, setReasonType] = useState<"late" | "early">("late")
  const [reason, setReason] = useState("")
  const [newEmployee, setNewEmployee] = useState({ name: "", position: "", fingerprintId: "" })
  const [addEmployeeDialog, setAddEmployeeDialog] = useState(false)

  const [selectedMonth, setSelectedMonth] = useState<string>("")
  const [selectedYear, setSelectedYear] = useState<string>("")
  const [archiveData, setArchiveData] = useState<AttendanceRecord[]>([])

  const getCurrentTime = () => {
    return new Date().toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" })
  }

  const getCurrentDate = () => {
    return new Date().toLocaleDateString("uz-UZ")
  }

  const calculateStatus = (checkInTime: string): "on-time" | "late" | "very-late" => {
    const [checkHour, checkMinute] = checkInTime.split(":").map(Number)
    const [workHour, workMinute] = WORK_START_TIME.split(":").map(Number)

    const checkInMinutes = checkHour * 60 + checkMinute
    const workStartMinutes = workHour * 60 + workMinute
    const lateMinutes = checkInMinutes - workStartMinutes

    if (lateMinutes <= 0) return "on-time"
    if (lateMinutes <= LATE_THRESHOLD) return "late"
    return "very-late"
  }

  const calculateHoursWorked = (checkIn: string, checkOut?: string): number => {
    if (!checkOut) return 0

    const [inHour, inMinute] = checkIn.split(":").map(Number)
    const [outHour, outMinute] = checkOut.split(":").map(Number)

    const inMinutes = inHour * 60 + inMinute
    const outMinutes = outHour * 60 + outMinute

    return Math.max(0, (outMinutes - inMinutes) / 60)
  }

  const handleFingerprint = (employee: Employee) => {
    const today = getCurrentDate()
    const currentTime = getCurrentTime()

    const existingRecord = attendanceRecords.find(
      (record) => record.employeeId === employee.id && record.date === today,
    )

    if (!existingRecord) {
      // Check in
      const status = calculateStatus(currentTime)

      if (status === "very-late") {
        setSelectedEmployee(employee)
        setReasonType("late")
        setReasonDialog(true)
        return
      }

      const newRecord: AttendanceRecord = {
        id: Date.now().toString(),
        employeeId: employee.id,
        date: today,
        checkIn: currentTime,
        status,
        hoursWorked: 0,
      }

      setAttendanceRecords((prev) => [...prev, newRecord])
    } else if (!existingRecord.checkOut) {
      // Check out
      const [currentHour, currentMinute] = currentTime.split(":").map(Number)
      const [workEndHour, workEndMinute] = WORK_END_TIME.split(":").map(Number)

      const currentMinutes = currentHour * 60 + currentMinute
      const workEndMinutes = workEndHour * 60 + workEndMinute

      if (currentMinutes < workEndMinutes) {
        setSelectedEmployee(employee)
        setReasonType("early")
        setReasonDialog(true)
        return
      }

      const hoursWorked = calculateHoursWorked(existingRecord.checkIn!, currentTime)

      setAttendanceRecords((prev) =>
        prev.map((record) =>
          record.id === existingRecord.id ? { ...record, checkOut: currentTime, hoursWorked } : record,
        ),
      )
    }
  }

  const handleReasonSubmit = () => {
    if (!selectedEmployee) return

    const today = getCurrentDate()
    const currentTime = getCurrentTime()

    if (reasonType === "late") {
      const newRecord: AttendanceRecord = {
        id: Date.now().toString(),
        employeeId: selectedEmployee.id,
        date: today,
        checkIn: currentTime,
        status: "very-late",
        lateReason: reason,
        hoursWorked: 0,
      }
      setAttendanceRecords((prev) => [...prev, newRecord])
    } else {
      const existingRecord = attendanceRecords.find(
        (record) => record.employeeId === selectedEmployee.id && record.date === today,
      )

      if (existingRecord) {
        const hoursWorked = calculateHoursWorked(existingRecord.checkIn!, currentTime)
        setAttendanceRecords((prev) =>
          prev.map((record) =>
            record.id === existingRecord.id
              ? { ...record, checkOut: currentTime, hoursWorked, earlyLeaveReason: reason }
              : record,
          ),
        )
      }
    }

    setReasonDialog(false)
    setReason("")
    setSelectedEmployee(null)
  }

  const addEmployee = () => {
    // Validation
    if (!newEmployee.name.trim() || !newEmployee.position.trim() || !newEmployee.fingerprintId.trim()) {
      alert("Barcha maydonlarni to'ldiring!")
      return
    }

    // Check if fingerprint ID already exists
    const existingEmployee = employees.find((emp) => emp.fingerprintId === newEmployee.fingerprintId)
    if (existingEmployee) {
      alert("Bu barmoq izi ID allaqachon mavjud!")
      return
    }

    const employee: Employee = {
      id: Date.now().toString(),
      name: newEmployee.name.trim(),
      position: newEmployee.position.trim(),
      fingerprintId: newEmployee.fingerprintId.trim(),
    }

    setEmployees((prev) => [...prev, employee])
    setNewEmployee({ name: "", position: "", fingerprintId: "" })
    setAddEmployeeDialog(false)

    // Success message
    alert(`${employee.name} muvaffaqiyatli qo'shildi!`)
  }

  const getTodayAttendance = () => {
    const today = getCurrentDate()
    return attendanceRecords.filter((record) => record.date === today)
  }

  const getMonthlyStats = (employeeId: string) => {
    const currentMonth = new Date().getMonth()
    const currentYear = new Date().getFullYear()

    const monthlyRecords = attendanceRecords.filter((record) => {
      const recordDate = new Date(record.date.split(".").reverse().join("-"))
      return (
        record.employeeId === employeeId &&
        recordDate.getMonth() === currentMonth &&
        recordDate.getFullYear() === currentYear
      )
    })

    const totalHours = monthlyRecords.reduce((sum, record) => sum + record.hoursWorked, 0)
    const workingDays = monthlyRecords.length
    const expectedHours = workingDays * 8.5 // 8.5 soat kunlik ish

    return { totalHours, workingDays, expectedHours }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "on-time":
        return "bg-green-500"
      case "late":
        return "bg-yellow-500"
      case "very-late":
        return "bg-red-500"
      default:
        return "bg-gray-500"
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "on-time":
        return "Vaqtida"
      case "late":
        return "Kechikdi"
      case "very-late":
        return "Juda kechikdi"
      default:
        return "Kelmadi"
    }
  }

  const getAvailableMonths = () => {
    const months = new Set<string>()
    attendanceRecords.forEach((record) => {
      const date = new Date(record.date.split(".").reverse().join("-"))
      const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
      months.add(monthYear)
    })
    return Array.from(months).sort().reverse()
  }

  const getMonthName = (monthNumber: number) => {
    const months = [
      "Yanvar",
      "Fevral",
      "Mart",
      "Aprel",
      "May",
      "Iyun",
      "Iyul",
      "Avgust",
      "Sentabr",
      "Oktabr",
      "Noyabr",
      "Dekabr",
    ]
    return months[monthNumber - 1]
  }

  const getArchiveStats = (month: string, year: string) => {
    const targetMonth = Number.parseInt(month) - 1
    const targetYear = Number.parseInt(year)

    const monthlyRecords = attendanceRecords.filter((record) => {
      const recordDate = new Date(record.date.split(".").reverse().join("-"))
      return recordDate.getMonth() === targetMonth && recordDate.getFullYear() === targetYear
    })

    return employees.map((employee) => {
      const employeeRecords = monthlyRecords.filter((record) => record.employeeId === employee.id)
      const totalHours = employeeRecords.reduce((sum, record) => sum + record.hoursWorked, 0)
      const workingDays = employeeRecords.length
      const expectedHours = workingDays * 8.5
      const efficiency = expectedHours > 0 ? (totalHours / expectedHours) * 100 : 0
      const lateCount = employeeRecords.filter(
        (record) => record.status === "late" || record.status === "very-late",
      ).length

      return {
        employee,
        totalHours,
        workingDays,
        expectedHours,
        efficiency,
        lateCount,
        records: employeeRecords,
      }
    })
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">SmartDavomat Tizimi</h1>
          <p className="text-gray-600">Xodimlar davomatini avtomatik nazorat qilish tizimi</p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Jami xodimlar</p>
                  <p className="text-2xl font-bold text-gray-900">{employees.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <UserCheck className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Bugun kelganlar</p>
                  <p className="text-2xl font-bold text-gray-900">{getTodayAttendance().length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-orange-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Joriy vaqt</p>
                  <p className="text-2xl font-bold text-gray-900">{getCurrentTime()}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Calendar className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Bugungi sana</p>
                  <p className="text-2xl font-bold text-gray-900">{getCurrentDate()}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="attendance" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="attendance">Davomat belgilash</TabsTrigger>
            <TabsTrigger value="today">Bugungi davomat</TabsTrigger>
            <TabsTrigger value="monthly">Oylik hisobot</TabsTrigger>
            <TabsTrigger value="archive">Arxiv</TabsTrigger>
            <TabsTrigger value="employees">Xodimlar</TabsTrigger>
          </TabsList>

          <TabsContent value="attendance">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Fingerprint className="h-5 w-5" />
                  Barmoq izi orqali davomat belgilash
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {employees.map((employee) => {
                    const todayRecord = getTodayAttendance().find((r) => r.employeeId === employee.id)
                    return (
                      <Card key={employee.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <h3 className="font-semibold">{employee.name}</h3>
                              <p className="text-sm text-gray-600">{employee.position}</p>
                            </div>
                            {todayRecord && (
                              <Badge className={`${getStatusColor(todayRecord.status)} text-white`}>
                                {getStatusText(todayRecord.status)}
                              </Badge>
                            )}
                          </div>

                          {todayRecord && (
                            <div className="text-sm text-gray-600 mb-3">
                              <p>Keldi: {todayRecord.checkIn}</p>
                              {todayRecord.checkOut && <p>Ketdi: {todayRecord.checkOut}</p>}
                            </div>
                          )}

                          <Button
                            onClick={() => handleFingerprint(employee)}
                            className="w-full"
                            variant={todayRecord?.checkOut ? "secondary" : "default"}
                            disabled={!!todayRecord?.checkOut}
                          >
                            <Fingerprint className="h-4 w-4 mr-2" />
                            {!todayRecord ? "Keldi" : !todayRecord.checkOut ? "Ketdi" : "Tugallandi"}
                          </Button>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="today">
            <Card>
              <CardHeader>
                <CardTitle>Bugungi davomat</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {getTodayAttendance().map((record) => {
                    const employee = employees.find((e) => e.id === record.employeeId)
                    return (
                      <div key={record.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-4">
                          <Badge className={`${getStatusColor(record.status)} text-white`}>
                            {getStatusText(record.status)}
                          </Badge>
                          <div>
                            <h3 className="font-semibold">{employee?.name}</h3>
                            <p className="text-sm text-gray-600">{employee?.position}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm">Keldi: {record.checkIn}</p>
                          {record.checkOut && <p className="text-sm">Ketdi: {record.checkOut}</p>}
                          {record.lateReason && <p className="text-xs text-red-600">Sabab: {record.lateReason}</p>}
                          {record.earlyLeaveReason && (
                            <p className="text-xs text-orange-600">Erta ketish: {record.earlyLeaveReason}</p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="monthly">
            <Card>
              <CardHeader>
                <CardTitle>Oylik hisobot</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {employees.map((employee) => {
                    const stats = getMonthlyStats(employee.id)
                    const efficiency = stats.expectedHours > 0 ? (stats.totalHours / stats.expectedHours) * 100 : 0

                    return (
                      <div key={employee.id} className="p-4 border rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h3 className="font-semibold">{employee.name}</h3>
                            <p className="text-sm text-gray-600">{employee.position}</p>
                          </div>
                          <Badge
                            variant={efficiency >= 90 ? "default" : efficiency >= 70 ? "secondary" : "destructive"}
                          >
                            {efficiency.toFixed(1)}%
                          </Badge>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div>
                            <p className="text-gray-600">Ish kunlari</p>
                            <p className="font-semibold">{stats.workingDays}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Ishlangan soatlar</p>
                            <p className="font-semibold">{stats.totalHours.toFixed(1)}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Kutilgan soatlar</p>
                            <p className="font-semibold">{stats.expectedHours.toFixed(1)}</p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="archive">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Arxiv - O'tgan oylar hisoboti
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-6 flex gap-4 items-end">
                  <div className="flex-1">
                    <Label htmlFor="archive-month">Oy</Label>
                    <select
                      id="archive-month"
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Oyni tanlang</option>
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={String(i + 1).padStart(2, "0")}>
                          {getMonthName(i + 1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex-1">
                    <Label htmlFor="archive-year">Yil</Label>
                    <select
                      id="archive-year"
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Yilni tanlang</option>
                      {Array.from({ length: 5 }, (_, i) => {
                        const year = new Date().getFullYear() - i
                        return (
                          <option key={year} value={String(year)}>
                            {year}
                          </option>
                        )
                      })}
                    </select>
                  </div>
                  <Button
                    onClick={() => {
                      if (selectedMonth && selectedYear) {
                        const stats = getArchiveStats(selectedMonth, selectedYear)
                        setArchiveData(stats.flatMap((stat) => stat.records))
                      }
                    }}
                    disabled={!selectedMonth || !selectedYear}
                  >
                    Ko'rish
                  </Button>
                </div>

                {selectedMonth && selectedYear && (
                  <div className="space-y-6">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold text-blue-900 mb-2">
                        {getMonthName(Number.parseInt(selectedMonth))} {selectedYear} - Umumiy statistika
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-blue-600">
                            {getArchiveStats(selectedMonth, selectedYear).reduce(
                              (sum, stat) => sum + stat.workingDays,
                              0,
                            )}
                          </p>
                          <p className="text-sm text-gray-600">Jami ish kunlari</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-green-600">
                            {getArchiveStats(selectedMonth, selectedYear)
                              .reduce((sum, stat) => sum + stat.totalHours, 0)
                              .toFixed(1)}
                          </p>
                          <p className="text-sm text-gray-600">Jami ishlangan soatlar</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-orange-600">
                            {getArchiveStats(selectedMonth, selectedYear).reduce(
                              (sum, stat) => sum + stat.lateCount,
                              0,
                            )}
                          </p>
                          <p className="text-sm text-gray-600">Jami kechikishlar</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-purple-600">
                            {(
                              getArchiveStats(selectedMonth, selectedYear).reduce(
                                (sum, stat) => sum + stat.efficiency,
                                0,
                              ) / employees.length
                            ).toFixed(1)}
                            %
                          </p>
                          <p className="text-sm text-gray-600">O'rtacha samaradorlik</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-lg font-semibold">Xodimlar bo'yicha batafsil hisobot</h4>
                      {getArchiveStats(selectedMonth, selectedYear).map((stat) => (
                        <div key={stat.employee.id} className="p-4 border rounded-lg bg-white">
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <h3 className="font-semibold text-lg">{stat.employee.name}</h3>
                              <p className="text-sm text-gray-600">{stat.employee.position}</p>
                            </div>
                            <div className="text-right">
                              <Badge
                                variant={
                                  stat.efficiency >= 90
                                    ? "default"
                                    : stat.efficiency >= 70
                                      ? "secondary"
                                      : "destructive"
                                }
                                className="text-lg px-3 py-1"
                              >
                                {stat.efficiency.toFixed(1)}%
                              </Badge>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm mb-4">
                            <div className="text-center p-2 bg-gray-50 rounded">
                              <p className="text-gray-600">Ish kunlari</p>
                              <p className="font-semibold text-lg">{stat.workingDays}</p>
                            </div>
                            <div className="text-center p-2 bg-green-50 rounded">
                              <p className="text-gray-600">Ishlangan soatlar</p>
                              <p className="font-semibold text-lg text-green-600">{stat.totalHours.toFixed(1)}</p>
                            </div>
                            <div className="text-center p-2 bg-blue-50 rounded">
                              <p className="text-gray-600">Kutilgan soatlar</p>
                              <p className="font-semibold text-lg text-blue-600">{stat.expectedHours.toFixed(1)}</p>
                            </div>
                            <div className="text-center p-2 bg-red-50 rounded">
                              <p className="text-gray-600">Kechikishlar</p>
                              <p className="font-semibold text-lg text-red-600">{stat.lateCount}</p>
                            </div>
                            <div className="text-center p-2 bg-yellow-50 rounded">
                              <p className="text-gray-600">Farq</p>
                              <p
                                className={`font-semibold text-lg ${stat.totalHours >= stat.expectedHours ? "text-green-600" : "text-red-600"}`}
                              >
                                {stat.totalHours >= stat.expectedHours ? "+" : ""}
                                {(stat.totalHours - stat.expectedHours).toFixed(1)}h
                              </p>
                            </div>
                          </div>

                          {stat.records.length > 0 && (
                            <div className="mt-4">
                              <h5 className="font-medium mb-2">Kunlik davomat:</h5>
                              <div className="max-h-40 overflow-y-auto">
                                <div className="space-y-1">
                                  {stat.records.map((record) => (
                                    <div
                                      key={record.id}
                                      className="flex justify-between items-center text-xs p-2 bg-gray-50 rounded"
                                    >
                                      <span>{record.date}</span>
                                      <div className="flex items-center gap-2">
                                        <Badge size="sm" className={`${getStatusColor(record.status)} text-white`}>
                                          {getStatusText(record.status)}
                                        </Badge>
                                        <span>Keldi: {record.checkIn}</span>
                                        {record.checkOut && <span>Ketdi: {record.checkOut}</span>}
                                        <span className="font-medium">{record.hoursWorked.toFixed(1)}h</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedMonth &&
                  selectedYear &&
                  getArchiveStats(selectedMonth, selectedYear).every((stat) => stat.records.length === 0) && (
                    <div className="text-center py-8">
                      <p className="text-gray-500">Bu oy uchun ma'lumotlar topilmadi</p>
                    </div>
                  )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="employees">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Xodimlar ro'yxati
                  <Dialog open={addEmployeeDialog} onOpenChange={setAddEmployeeDialog}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Yangi xodim
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Yangi xodim qo'shish</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="name">Ism familya</Label>
                          <Input
                            id="name"
                            value={newEmployee.name}
                            onChange={(e) => setNewEmployee((prev) => ({ ...prev, name: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label htmlFor="position">Lavozim</Label>
                          <Input
                            id="position"
                            value={newEmployee.position}
                            onChange={(e) => setNewEmployee((prev) => ({ ...prev, position: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label htmlFor="fingerprint">Barmoq izi ID</Label>
                          <Input
                            id="fingerprint"
                            value={newEmployee.fingerprintId}
                            onChange={(e) => setNewEmployee((prev) => ({ ...prev, fingerprintId: e.target.value }))}
                          />
                        </div>
                        <Button onClick={addEmployee} className="w-full">
                          Qo'shish
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {employees.map((employee) => (
                    <div key={employee.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h3 className="font-semibold">{employee.name}</h3>
                        <p className="text-sm text-gray-600">{employee.position}</p>
                        <p className="text-xs text-gray-500">ID: {employee.fingerprintId}</p>
                      </div>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          if (confirm(`${employee.name}ni o'chirishni xohlaysizmi?`)) {
                            setEmployees((prev) => prev.filter((emp) => emp.id !== employee.id))
                            // Also remove their attendance records
                            setAttendanceRecords((prev) => prev.filter((record) => record.employeeId !== employee.id))
                          }
                        }}
                      >
                        O'chirish
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Reason Dialog */}
        <Dialog open={reasonDialog} onOpenChange={setReasonDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{reasonType === "late" ? "Kechikish sababi" : "Erta ketish sababi"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="reason">Sabab</Label>
                <Textarea
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={reasonType === "late" ? "Nima uchun kech qoldingiz?" : "Nima uchun erta ketayapsiz?"}
                />
              </div>
              <Button onClick={handleReasonSubmit} className="w-full">
                Tasdiqlash
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
