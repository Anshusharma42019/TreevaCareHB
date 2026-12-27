 import mongoose from 'mongoose';

const verificationSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true, unique: true },
    title: { type: String, required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' },
    dueDate: { type: Date },
    cityVillageType: { type: String, enum: ['city', 'village'], default: 'city' },
    cityVillage: { type: String },
    houseNo: { type: String },
    postOffice: { type: String },
    district: { type: String },
    landmark: { type: String },
    pincode: { type: String },
    state: { type: String },
    address: { type: String },
    notes: [
      {
        text: { type: String, required: true },
        source: { type: String },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        createdByName: { type: String },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    description: { type: String },
    reminderAt: { type: Date },
    problem: { type: String },
    age: { type: Number },
    weight: { type: Number },
    height: { type: Number },
    gender: { type: String },
    occupation: { type: String },
    maritalStatus: { type: String },
    otherProblems: { type: String },
    problemDuration: { type: String },
    price: { type: Number },
    relief_percentage: { type: Number, default: null },
    department: {
      type: String,
      enum: ['male', 'ortho', 'skin'],
      default: null,
    },
    status: { type: String, enum: ['pending', 'verified', 'dispatch', 'dispatched', 'rejected', 'on_hold'], default: 'pending' },
    onHoldUntil: { type: Date },
    onHoldAt: { type: Date },
    onHoldReason: { type: String },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
    isArchived: { type: Boolean, default: false },
    prescribedMedicines: [
      {
        id: { type: mongoose.Schema.Types.Mixed },
        name: { type: String },
        dosage: { type: String },
        frequency: { type: String },
        timing: { type: String },
        duration: { type: String },
      },
    ],
  },
  { timestamps: true }
); 

verificationSchema.index({ isDeleted: 1, isArchived: 1, status: 1, createdAt: -1 });
verificationSchema.index({ isDeleted: 1, isArchived: 1, department: 1, status: 1, createdAt: -1 });
verificationSchema.index({ isDeleted: 1, isArchived: 1, assignedTo: 1, status: 1, createdAt: -1 });
verificationSchema.index({ status: 1, createdAt: -1 });
verificationSchema.index({ assignedTo: 1, createdAt: -1 });
verificationSchema.index({ assignedTo: 1, updatedAt: -1 });
verificationSchema.index({ department: 1, status: 1, updatedAt: -1 });
verificationSchema.index({ assignedTo: 1, department: 1, status: 1, updatedAt: -1 });
verificationSchema.index({ assignedTo: 1, department: 1, status: 1, createdAt: -1 });
verificationSchema.index({ lead: 1 });

export default mongoose.model('Verification', verificationSchema);
