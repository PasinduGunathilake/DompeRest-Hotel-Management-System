"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Edit, Save, X, PlusCircle, Check } from "lucide-react";
import { roomSchema, validateData } from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";

interface Room {
  room_id: string;
  room_number: string;
  room_type: string;
  floor: number;
  status: string;
  amenities: string[];
}

export default function RoomManagerPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // New room form state
  const [roomNumber, setRoomNumber] = useState("");
  const [roomType, setRoomType] = useState("Standard");
  const [floor, setFloor] = useState("1");
  const [amenityInput, setAmenityInput] = useState("");
  const [amenitiesList, setAmenitiesList] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNumber, setEditNumber] = useState("");
  const [editType, setEditType] = useState("");
  const [editFloor, setEditFloor] = useState("");
  const [editAmenities, setEditAmenities] = useState<string[]>([]);
  const [editAmenityInput, setEditAmenityInput] = useState("");
  const [editErrors, setEditErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/rooms");
      if (res.ok) {
        const data = await res.json();
        setRooms(data);
      } else {
        setError("Failed to load rooms.");
      }
    } catch (err) {
      setError("Network error when loading rooms.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddAmenity = () => {
    if (amenityInput.trim() && !amenitiesList.includes(amenityInput.trim())) {
      setAmenitiesList([...amenitiesList, amenityInput.trim()]);
      setAmenityInput("");
    }
  };

  const handleRemoveAmenity = (index: number) => {
    setAmenitiesList(amenitiesList.filter((_, i) => i !== index));
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const validation = validateData(roomSchema, {
      room_number: roomNumber,
      room_type: roomType,
      floor,
      amenities: amenitiesList,
    });

    if (!validation.success) {
      setFieldErrors(validation.errors);
      setError(validation.message);
      return;
    }

    setFieldErrors({});

    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_number: validation.data.room_number,
          room_type: validation.data.room_type,
          floor: validation.data.floor,
          amenities: validation.data.amenities,
        }),
      });

      if (res.ok) {
        setSuccess("Room created successfully!");
        setRoomNumber("");
        setAmenitiesList([]);
        setFieldErrors({});
        fetchRooms();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to create room.");
      }
    } catch (err) {
      setError("Network error creating room.");
    }
  };

  const startEdit = (room: Room) => {
    setEditingId(room.room_id);
    setEditNumber(room.room_number);
    setEditType(room.room_type);
    setEditFloor(room.floor.toString());
    setEditAmenities(room.amenities);
    setEditErrors({});
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditErrors({});
  };

  const handleAddEditAmenity = () => {
    if (editAmenityInput.trim() && !editAmenities.includes(editAmenityInput.trim())) {
      setEditAmenities([...editAmenities, editAmenityInput.trim()]);
      setEditAmenityInput("");
    }
  };

  const handleRemoveEditAmenity = (index: number) => {
    setEditAmenities(editAmenities.filter((_, i) => i !== index));
  };

  const handleUpdateRoom = async (id: string) => {
    setError("");
    setSuccess("");

    const validation = validateData(roomSchema, {
      room_number: editNumber,
      room_type: editType,
      floor: editFloor,
      amenities: editAmenities,
    });

    if (!validation.success) {
      setEditErrors(validation.errors);
      setError(validation.message);
      return;
    }

    setEditErrors({});

    try {
      const res = await fetch(`/api/rooms/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_number: validation.data.room_number,
          room_type: validation.data.room_type,
          floor: validation.data.floor,
          amenities: validation.data.amenities,
        }),
      });

      if (res.ok) {
        setSuccess("Room updated successfully!");
        setEditingId(null);
        setEditErrors({});
        fetchRooms();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to update room.");
      }
    } catch (err) {
      setError("Network error updating room.");
    }
  };

  const handleDeleteRoom = async (id: string) => {
    if (!confirm("Are you sure you want to delete this room?")) return;

    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/rooms/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setSuccess("Room deleted successfully.");
        fetchRooms();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to delete room.");
      }
    } catch (err) {
      setError("Network error deleting room.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Room Settings</h2>
        <p className="text-slate-500 dark:text-slate-400">Configure and manage hotel rooms, floors, and basic features.</p>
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
        {/* Creation Form Card */}
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl shadow-sm h-fit">
          <h3 className="font-semibold text-lg text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-blue-600" />
            Add New Room
          </h3>

          <form onSubmit={handleCreateRoom} noValidate className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Room Number *</label>
              <input
                type="text"
                placeholder="e.g. 104"
                value={roomNumber}
                onChange={(e) => {
                  setRoomNumber(e.target.value);
                  if (fieldErrors.room_number) setFieldErrors(prev => ({ ...prev, room_number: undefined }));
                }}
                className={`w-full px-3 py-2 border rounded-lg bg-transparent focus:ring-2 focus:ring-blue-500 outline-none text-sm ${
                  fieldErrors.room_number
                    ? "border-rose-500 ring-1 ring-rose-500/25"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              />
              <FormFieldError error={fieldErrors.room_number} />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Room Type</label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-950 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800 dark:text-slate-200"
              >
                <option value="Standard">Standard</option>
                <option value="Deluxe">Deluxe</option>
                <option value="Suite">Suite</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Floor *</label>
              <input
                type="number"
                min="0"
                max="200"
                value={floor}
                onChange={(e) => {
                  setFloor(e.target.value);
                  if (fieldErrors.floor) setFieldErrors(prev => ({ ...prev, floor: undefined }));
                }}
                className={`w-full px-3 py-2 border rounded-lg bg-transparent focus:ring-2 focus:ring-blue-500 outline-none text-sm ${
                  fieldErrors.floor
                    ? "border-rose-500 ring-1 ring-rose-500/25"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              />
              <FormFieldError error={fieldErrors.floor} />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Amenities</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. WiFi"
                  value={amenityInput}
                  onChange={(e) => setAmenityInput(e.target.value)}
                  className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                />
                <button
                  type="button"
                  onClick={handleAddAmenity}
                  className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-lg hover:bg-slate-200 font-medium text-sm transition-colors"
                >
                  Add
                </button>
              </div>
              
              {/* Amenities Tags */}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {amenitiesList.map((amenity, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 text-xs font-semibold"
                  >
                    {amenity}
                    <button type="button" onClick={() => handleRemoveAmenity(idx)} className="hover:text-blue-900">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm transition-colors mt-4"
            >
              Create Room
            </button>
          </form>
        </div>

        {/* Room Table Card */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden flex flex-col h-[550px]">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-950">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200">Room Inventory List</h3>
            <span className="text-xs text-slate-500">{rooms.length} Rooms</span>
          </div>

          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="flex justify-center items-center h-full text-slate-400">Loading rooms...</div>
            ) : rooms.length === 0 ? (
              <div className="flex justify-center items-center h-full text-slate-400">No rooms configured.</div>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800 sticky top-0">
                  <tr>
                    <th className="p-4">Room No</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Floor</th>
                    <th className="p-4">Amenities</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                  {rooms.map((room) => {
                    const isEditing = editingId === room.room_id;

                    return (
                      <tr key={room.room_id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/20">
                        <td className="p-4 font-semibold text-slate-950 dark:text-slate-100">
                          {isEditing ? (
                            <div>
                              <input
                                type="text"
                                value={editNumber}
                                onChange={(e) => {
                                  setEditNumber(e.target.value);
                                  if (editErrors.room_number) setEditErrors(prev => ({ ...prev, room_number: undefined }));
                                }}
                                className={`w-24 px-2 py-1 border rounded bg-transparent focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold ${
                                  editErrors.room_number ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                                }`}
                              />
                              <FormFieldError error={editErrors.room_number} />
                            </div>
                          ) : (
                            room.room_number
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <select
                              value={editType}
                              onChange={(e) => setEditType(e.target.value)}
                              className="px-2 py-1 border border-slate-200 dark:border-slate-800 rounded bg-white dark:bg-slate-950 focus:ring-2 focus:ring-blue-500 outline-none text-sm text-slate-800 dark:text-slate-200"
                            >
                              <option value="Standard">Standard</option>
                              <option value="Deluxe">Deluxe</option>
                              <option value="Suite">Suite</option>
                            </select>
                          ) : (
                            room.room_type
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <div>
                              <input
                                type="number"
                                min="0"
                                max="200"
                                value={editFloor}
                                onChange={(e) => {
                                  setEditFloor(e.target.value);
                                  if (editErrors.floor) setEditErrors(prev => ({ ...prev, floor: undefined }));
                                }}
                                className={`w-16 px-2 py-1 border rounded bg-transparent focus:ring-2 focus:ring-blue-500 outline-none text-sm ${
                                  editErrors.floor ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                                }`}
                              />
                              <FormFieldError error={editErrors.floor} />
                            </div>
                          ) : (
                            room.floor
                          )}
                        </td>
                        <td className="p-4 max-w-[200px]">
                          {isEditing ? (
                            <div className="space-y-2">
                              <div className="flex gap-1">
                                <input
                                  type="text"
                                  placeholder="New"
                                  value={editAmenityInput}
                                  onChange={(e) => setEditAmenityInput(e.target.value)}
                                  className="w-24 px-2 py-0.5 border border-slate-200 dark:border-slate-800 rounded bg-transparent text-xs outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={handleAddEditAmenity}
                                  className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-xs rounded"
                                >
                                  +
                                </button>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {editAmenities.map((amenity, idx) => (
                                  <span
                                    key={idx}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 text-[10px] font-semibold"
                                  >
                                    {amenity}
                                    <button type="button" onClick={() => handleRemoveEditAmenity(idx)}>
                                      <X className="h-2 w-2" />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {room.amenities.map((amenity, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold"
                                >
                                  {amenity}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          {isEditing ? (
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => handleUpdateRoom(room.room_id)}
                                className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded"
                                title="Save changes"
                              >
                                <Save className="h-4 w-4" />
                              </button>
                              <button
                                onClick={cancelEdit}
                                className="p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 rounded"
                                title="Cancel"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => startEdit(room)}
                                className="p-1 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-900 rounded"
                                title="Edit"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteRoom(room.room_id)}
                                className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
