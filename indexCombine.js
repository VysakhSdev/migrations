const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schemas for referenced collections
const genderSchema = new mongoose.Schema({
  gn_id: { type: Number, required: true, unique: true, index: true },
  gn_name: { type: String, required: false, maxlength: 45, default: '' }
}, { collection: 'genders' });

const districtSchema = new mongoose.Schema({
  d_id: { type: Number, required: true, unique: true, index: true },
  d_name: { type: String, required: true, maxlength: 45 },
  s_id: { type: mongoose.Schema.Types.ObjectId, ref: 'State', required: true, index: true }
}, { collection: 'districts' });

const stateSchema = new mongoose.Schema({
  s_id: { type: Number, required: true, unique: true, index: true },
  s_name: { type: String, required: true, maxlength: 45 },
  c_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Country', required: true, index: true }
}, { collection: 'states' });

const countrySchema = new mongoose.Schema({
  c_id: { type: Number, required: true, unique: true, index: true },
  c_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'countries' });

const profileCreatedSchema = new mongoose.Schema({
  prc_id: { type: Number, required: true, unique: true, index: true },
  prc_name: { type: String, required: false, maxlength: 45, default: '' }
}, { collection: 'profile_created' });

const religionSchema = new mongoose.Schema({
  rg_id: { type: Number, required: true, unique: true, index: true },
  rg_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'religions' });

const castSchema = new mongoose.Schema({
  ct_id: { type: Number, required: true, unique: true, index: true },
  ct_name: { type: String, required: true, maxlength: 45 },
  ct_relig: { type: mongoose.Schema.Types.ObjectId, ref: 'Religion', required: true, index: true }
}, { collection: 'casts' });

const maritalStatusSchema = new mongoose.Schema({
  ms_id: { type: Number, required: true, unique: true, index: true },
  ms_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'marital_status' });

// MongoDB Schema for mt_user_login
const userLoginSchema = new mongoose.Schema({
  us_prfid: { type: Number, required: true, unique: true, index: true },
  us_phone: { type: String, required: false, maxlength: 45, default: '' },
  us_email: { type: String, required: false, maxlength: 65, default: '' },
  us_password: { type: String, required: false, maxlength: 155, default: '' },
  us_salt: { type: String, required: false, maxlength: 45, default: '' },
  us_package: { type: Number, required: false, default: 0 },
  us_regdate: { type: Date, required: false, default: Date.now },
  us_gender: { type: mongoose.Schema.Types.ObjectId, ref: 'Gender', required: false, index: true },
  us_name: { type: String, required: false, maxlength: 45, default: '' },
  us_dob: { type: Date, required: false },
  us_district: { type: mongoose.Schema.Types.ObjectId, ref: 'District', required: false, index: true },
  us_location: { type: String, required: false, maxlength: 45, default: '' },
  us_religion: { type: mongoose.Schema.Types.ObjectId, ref: 'Religion', required: false, index: true },
  us_cast: { type: mongoose.Schema.Types.ObjectId, ref: 'Cast', required: false, index: true },
  us_cratedfor: { type: mongoose.Schema.Types.ObjectId, ref: 'ProfileCreated', required: false, index: true },
  us_age: { type: Number, required: false, index: true },
  us_address1: { type: String, required: false },
  us_address2: { type: String, required: false },
  us_state: { type: mongoose.Schema.Types.ObjectId, ref: 'State', required: false, index: true },
  us_country: { type: mongoose.Schema.Types.ObjectId, ref: 'Country', required: false, index: true },
  us_city: { type: String, required: false, maxlength: 45, default: '' },
  us_otherno: { type: String, required: false, maxlength: 15, default: '' },
  us_status: { type: mongoose.Schema.Types.ObjectId, ref: 'MaritalStatus', required: false, index: true },
  us_photo_prct: { type: Boolean, required: false, default: false },
  us_c_code: { type: String, required: false, maxlength: 6, default: '' },
  us_o_c_code: { type: String, required: false, maxlength: 6, default: '' },
  Reg_IP: { type: String, required: false, maxlength: 150, default: '' },
  Lt_ip: { type: String, required: false, maxlength: 50, default: '' },
  profile_des: { type: String, required: false, maxlength: 200, default: '' },
  disability: { type: Boolean, required: false, default: false }
}, {
  collection: 'user',
  indexes: [
    { key: { us_phone: 1, us_email: 1 } }
  ]
});

// Create MongoDB models
const Gender = mongoose.model('Gender', genderSchema);
const District = mongoose.model('District', districtSchema);
const State = mongoose.model('State', stateSchema);
const Country = mongoose.model('Country', countrySchema);
const ProfileCreated = mongoose.model('ProfileCreated', profileCreatedSchema);
const Religion = mongoose.model('Religion', religionSchema);
const Cast = mongoose.model('Cast', castSchema);
const MaritalStatus = mongoose.model('MaritalStatus', maritalStatusSchema);
const UserLogin = mongoose.model('User', userLoginSchema);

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
async function migrateUserLoginData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_user_login');
    const totalRecords = countResult[0].count;
    console.log(`Total user login records to migrate: ${totalRecords}`);

    let skippedRecords = 0;
    let processedRecords = 0;

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing user login batch: ${offset} to ${Math.min(offset + BATCH_SIZE, totalRecords)}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_user_login LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents
      const mongoDocs = [];
      for (const row of rows) {
        // Map foreign keys to MongoDB ObjectIds
        const gender = row.us_gender ? await Gender.findOne({ gn_id: row.us_gender }) : null;
        if (row.us_gender && !gender) {
          console.warn(`Gender not found for us_gender: ${row.us_gender}. Setting us_gender to null for us_prfid: ${row.us_prfid}.`);
        }

        const district = row.us_district ? await District.findOne({ d_id: row.us_district }) : null;
        if (row.us_district && !district) {
          console.warn(`District not found for us_district: ${row.us_district}. Setting us_district to null for us_prfid: ${row.us_prfid}.`);
        }

        const religion = row.us_religion ? await Religion.findOne({ rg_id: row.us_religion }) : null;
        if (row.us_religion && !religion) {
          console.warn(`Religion not found for us_religion: ${row.us_religion}. Setting us_religion to null for us_prfid: ${row.us_prfid}.`);
        }

        const cast = row.us_cast ? await Cast.findOne({ ct_id: row.us_cast }) : null;
        if (row.us_cast && !cast) {
          console.warn(`Cast not found for us_cast: ${row.us_cast}. Setting us_cast to null for us_prfid: ${row.us_prfid}.`);
        }

        const createdFor = row.us_cratedfor ? await ProfileCreated.findOne({ prc_id: row.us_cratedfor }) : null;
        if (row.us_cratedfor && !createdFor) {
          console.warn(`ProfileCreated not found for us_cratedfor: ${row.us_cratedfor}. Setting us_cratedfor to null for us_prfid: ${row.us_prfid}.`);
        }

        const state = row.us_state ? await State.findOne({ s_id: row.us_state }) : null;
        if (row.us_state && !state) {
          console.warn(`State not found for us_state: ${row.us_state}. Setting us_state to null for us_prfid: ${row.us_prfid}.`);
        }

        const country = row.us_country ? await Country.findOne({ c_id: row.us_country }) : null;
        if (row.us_country && !country) {
          console.warn(`Country not found for us_country: ${row.us_country}. Setting us_country to null for us_prfid: ${row.us_prfid}.`);
        }

        const maritalStatus = row.us_status ? await MaritalStatus.findOne({ ms_id: row.us_status }) : null;
        if (row.us_status && !maritalStatus) {
          console.warn(`MaritalStatus not found for us_status: ${row.us_status}. Setting us_status to null for us_prfid: ${row.us_prfid}.`);
        }

        // Log missing required fields
        if (!row.us_phone) console.warn(`Missing us_phone for us_prfid: ${row.us_prfid}. Setting to empty string.`);
        if (!row.us_email) console.warn(`Missing us_email for us_prfid: ${row.us_prfid}. Setting to empty string.`);
        if (!row.us_password) console.warn(`Missing us_password for us_prfid: ${row.us_prfid}. Setting to empty string.`);
        if (!row.us_name) console.warn(`Missing us_name for us_prfid: ${row.us_prfid}. Setting to empty string.`);
        if (!row.us_age && row.us_age !== 0) console.warn(`Missing us_age for us_prfid: ${row.us_prfid}. Setting to null.`);
        if (!row.us_regdate) console.warn(`Missing us_regdate for us_prfid: ${row.us_prfid}. Setting to current date.`);

        console.log(`Preparing document: us_prfid=${row.us_prfid}, us_name=${row.us_name || ''}, us_email=${row.us_email || ''}`);
        mongoDocs.push({
          us_prfid: row.us_prfid,
          us_phone: row.us_phone || '',
          us_email: row.us_email || '',
          us_password: row.us_password || '',
          us_salt: row.us_salt || '',
          us_package: row.us_package || 0,
          us_regdate: row.us_regdate || new Date(),
          us_gender: gender ? gender._id : null,
          us_name: row.us_name || '',
          us_dob: row.us_dob || null,
          us_district: district ? district._id : null,
          us_location: row.us_location || '',
          us_religion: religion ? religion._id : null,
          us_cast: cast ? cast._id : null,
          us_cratedfor: createdFor ? createdFor._id : null,
          us_age: row.us_age || null,
          us_address1: row.us_address1 || '',
          us_address2: row.us_address2 || '',
          us_state: state ? state._id : null,
          us_country: country ? country._id : null,
          us_city: row.us_city || '',
          us_otherno: row.us_otherno || '',
          us_status: maritalStatus ? maritalStatus._id : null,
          us_photo_prct: row.us_photo_prct || false,
          us_c_code: row.us_c_code || '',
          us_o_c_code: row.us_o_c_code || '',
          Reg_IP: row.Reg_IP || '',
          Lt_ip: row.Lt_ip || '',
          profile_des: row.profile_des || '',
          disability: row.disability || false
        });
        processedRecords++;
      }

      // Insert batch into MongoDB
      try {
        await UserLogin.insertMany(mongoDocs, { ordered: false, writeConcern: { w: 'majority' } });
        console.log(`Successfully migrated user login batch: ${offset} to ${offset + mongoDocs.length}`);
      } catch (batchError) {
        console.error(`Error in user login batch ${offset} to ${Math.min(offset + BATCH_SIZE, totalRecords)}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await UserLogin.create(doc);
          } catch (docError) {
            console.error(`Error inserting user login document with us_prfid ${doc.us_prfid}:`, docError.message);
            skippedRecords++;
          }
        }
      }
    }

    console.log(`Migration summary: Processed ${processedRecords} records, Skipped ${skippedRecords} records`);
    console.log('User login migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('User login migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateUserLoginData();