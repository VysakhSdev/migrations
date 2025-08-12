const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_state (dependency for s_id reference)
const stateSchema = new mongoose.Schema({
  s_id: { type: Number, required: true, unique: true, index: true },
  s_name: { type: String, required: true, maxlength: 45 },
  c_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Country', required: true, index: true }
}, { collection: 'states' });

const State = mongoose.model('State', stateSchema);

// MongoDB Schema for mt_district
const districtSchema = new mongoose.Schema({
  d_id: { type: Number, required: true, unique: true, index: true },
  d_name: { type: String, required: true, maxlength: 45 },
  s_id: { type: mongoose.Schema.Types.ObjectId, ref: 'State', required: true, index: true }
}, { collection: 'districts' });

// Create MongoDB model
const District = mongoose.model('District', districtSchema);

// MySQL and MongoDB connection configurations
const mysqlConfig = {
  host: 'localhost',
  user: 'root',
  password: 'Vysakh@123',
  database: 'kalyanam'
};

const mongoUri = 'mongodb+srv://ajmal:ajmal@cluster0.usycx.mongodb.net/kalyanam?retryWrites=true&w=majority&appName=Cluster0';

// Batch size for processing
const BATCH_SIZE = 40000;

// Main migration function
async function migrateDistrictData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_district');
    const totalRecords = countResult[0].count;
    console.log(`Total district records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing district batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_district LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents
      const mongoDocs = [];
      for (const row of rows) {
        // Find the corresponding state _id in MongoDB based on s_id
        const state = await State.findOne({ s_id: row.s_id });
        if (!state) {
          console.warn(`State not found for s_id: ${row.s_id}. Skipping district with d_id: ${row.d_id}.`);
          continue;
        }

        mongoDocs.push({
          d_id: row.d_id,
          d_name: row.d_name,
          s_id: state._id // Use MongoDB ObjectId instead of MySQL s_id
        });
      }

      // Insert batch into MongoDB
      try {
        await District.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated district batch: ${offset} to ${offset + mongoDocs.length}`);
      } catch (batchError) {
        console.error(`Error in district batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await District.create(doc);
          } catch (docError) {
            console.error(`Error inserting district document with d_id ${doc.d_id}:`, docError.message);
          }
        }
      }
    }

    console.log('District migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('District migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateDistrictData();