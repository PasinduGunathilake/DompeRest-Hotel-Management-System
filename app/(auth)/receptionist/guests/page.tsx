"use client";

import { useEffect, useState } from "react";
import { Search, PlusCircle, Check, FileText, Upload, UserCheck } from "lucide-react";
import { receptionistGuestSchema, validateData } from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";

interface Guest {
  guest_id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  id_type: string | null;
  id_number: string | null;
  id_doc_url: string | null;
  id_verified: boolean;
}

export default function GuestDirectoryPage() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search
  const [searchQuery, setSearchQuery] = useState("");

  // Form states
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [idType, setIdType] = useState("NIC");
  const [idNumber, setIdNumber] = useState("");
  const [docUrl, setDocUrl] = useState("");
  const [verified, setVerified] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    fetchGuests();
  }, [searchQuery]);

  const fetchGuests = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/guests?query=${encodeURIComponent(searchQuery)}`);
      if (res.ok) {
        const data = await res.json();
        setGuests(data.guests || []);
      } else {
        setError("Failed to fetch guest directory.");
      }
    } catch (err) {
      setError("Network error when fetching guests.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setDocUrl(data.url);
        setSuccess("Document scanned and uploaded successfully!");
      } else {
        setError("File upload failed.");
      }
    } catch (err) {
      setError("Network error uploading file.");
    } finally {
      setUploading(false);
    }
  };

  const handleRegisterGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const validation = validateData(receptionistGuestSchema, {
      name,
      phone,
      email,
      address,
      idType,
      idNumber,
      docUrl,
      verified,
    });

    if (!validation.success) {
      setFieldErrors(validation.errors);
      setError(validation.message);
      return;
    }

    setFieldErrors({});

    try {
      const res = await fetch("/api/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || null,
          address: address.trim() || null,
          id_type: idType,
          id_number: idNumber.trim() || null,
          id_doc_url: docUrl || null,
          id_verified: verified,
        }),
      });

      if (res.ok) {
        setSuccess("Guest registered successfully!");
        setName("");
        setPhone("");
        setEmail("");
        setAddress("");
        setIdNumber("");
        setDocUrl("");
        setVerified(false);
        setFieldErrors({});
        fetchGuests();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to register guest.");
      }
    } catch (err) {
      setError("Network error registering guest.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Guest Register</h2>
        <p className="text-slate-500 dark:text-slate-400">Add, verify, and view guests profiles in the directory.</p>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900 p-4 rounded-xl text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900 p-4 rounded-xl text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-2">
          <Check className="h-4 w-4" />
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Registration Card Form */}
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl shadow-sm h-fit">
          <h3 className="font-semibold text-lg text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-blue-600" />
            Register Guest Profile
          </h3>

          <form onSubmit={handleRegisterGuest} noValidate className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
              <input
                type="text"
                placeholder="e.g. Robert Downey"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors(prev => ({ ...prev, name: undefined }));
                }}
                className={`w-full px-3 py-2 border rounded-lg bg-transparent focus:ring-2 focus:ring-blue-500 outline-none text-sm ${
                  fieldErrors.name
                    ? "border-rose-500 ring-1 ring-rose-500/25"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              />
              <FormFieldError error={fieldErrors.name} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone *</label>
                <input
                  type="text"
                  placeholder="e.g. +94771234567"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (fieldErrors.phone) setFieldErrors(prev => ({ ...prev, phone: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg bg-transparent focus:ring-2 focus:ring-blue-500 outline-none text-sm ${
                    fieldErrors.phone
                      ? "border-rose-500 ring-1 ring-rose-500/25"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                />
                <FormFieldError error={fieldErrors.phone} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                <input
                  type="email"
                  placeholder="e.g. mail@guest.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg bg-transparent focus:ring-2 focus:ring-blue-500 outline-none text-sm ${
                    fieldErrors.email
                      ? "border-rose-500 ring-1 ring-rose-500/25"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                />
                <FormFieldError error={fieldErrors.email} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Address</label>
              <input
                type="text"
                placeholder="e.g. 24, Flower Road, Colombo"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
              <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Identification</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">ID Type</label>
                  <select
                    value={idType}
                    onChange={(e) => setIdType(e.target.value)}
                    className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-950 text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="NIC">NIC</option>
                    <option value="Passport">Passport</option>
                    <option value="License">Driving License</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">ID Number</label>
                  <input
                    type="text"
                    placeholder="e.g. 199912345V"
                    value={idNumber}
                    onChange={(e) => {
                      setIdNumber(e.target.value);
                      if (fieldErrors.idNumber) setFieldErrors(prev => ({ ...prev, idNumber: undefined }));
                    }}
                    className={`w-full px-2 py-1.5 border rounded-lg bg-transparent outline-none text-xs focus:ring-2 focus:ring-blue-500 ${
                      fieldErrors.idNumber
                        ? "border-rose-500 ring-1 ring-rose-500/25"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.idNumber} />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Document Upload Scan</label>
              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-blue-500 rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors">
                  <div className="flex flex-col items-center justify-center pt-3 pb-4">
                    <Upload className="h-6 w-6 text-slate-400 mb-1" />
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {uploading ? "Uploading..." : "Click to upload scan"}
                    </p>
                  </div>
                  <input type="file" accept="image/*,application/pdf" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
              {docUrl && (
                <div className="mt-2 flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-blue-500" />
                    ID Document Attached
                  </span>
                  <a
                    href={docUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                  >
                    View File
                  </a>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 mt-2">
              <input
                type="checkbox"
                id="verifyCheckbox"
                checked={verified}
                onChange={(e) => setVerified(e.target.checked)}
                className="rounded border-slate-200 text-blue-600 focus:ring-blue-500 h-4 w-4"
              />
              <label htmlFor="verifyCheckbox" className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <UserCheck className="h-3.5 w-3.5 text-blue-500" />
                Mark ID as Verified
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm transition-colors mt-4"
            >
              Save Profile
            </button>
          </form>
        </div>

        {/* Directory Listing */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden flex flex-col h-[580px]">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/50 dark:bg-slate-950">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200">Registered Guests</h3>
            <div className="relative w-full sm:w-64 shrink-0">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name/phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="flex justify-center items-center h-full text-slate-400">Loading directory...</div>
            ) : guests.length === 0 ? (
              <div className="flex justify-center items-center h-full text-slate-400">No guests registered.</div>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800 sticky top-0">
                  <tr>
                    <th className="p-4">Name</th>
                    <th className="p-4">Phone</th>
                    <th className="p-4">Identity</th>
                    <th className="p-4 text-center">Verified</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                  {guests.map((guest) => (
                    <tr key={guest.guest_id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/20">
                      <td className="p-4">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 block">{guest.name}</span>
                        {guest.email && <span className="text-xs text-slate-400 block">{guest.email}</span>}
                      </td>
                      <td className="p-4 font-mono text-xs">{guest.phone}</td>
                      <td className="p-4">
                        {guest.id_type && guest.id_number ? (
                          <div className="text-xs text-slate-600 dark:text-slate-400">
                            <span className="font-semibold">{guest.id_type}:</span> {guest.id_number}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-xs">No ID Recorded</span>
                        )}
                      </td>
                      <td className="p-4 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                            guest.id_verified
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400"
                          }`}
                        >
                          {guest.id_verified ? "Verified" : "Pending"}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        {guest.id_doc_url && (
                          <a
                            href={guest.id_doc_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                          >
                            View ID Scan
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
