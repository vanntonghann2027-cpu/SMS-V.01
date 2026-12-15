/* ==========================================================================
   MoEYS SLP Template Auto-Fill, Export & Import Module
   (នាំចូលទម្រង់ SLP បំពេញទិន្នន័យរួច និងនាំចេញមកវិញ / នាំចូលទិន្នន័យពី SLP)
   Attaches directly to ScoreManagementApp.prototype
   ========================================================================== */

(function (AppProto) {
  'use strict';

  // Exact 95 columns (A..CQ) of the official SLP Data ("ទិន្នន័យ") sheet
  const SLP_COLUMNS = [
    { col: 1, key: 'studentId', header: 'អត្តលេខសិស្ស (Student ID) *', required: true, isText: true, width: 22 },
    { col: 2, key: 'lastName', header: 'នាមត្រកូល (Last name) *', required: true, width: 16 },
    { col: 3, key: 'firstName', header: 'នាមខ្លួន (First name) *', required: true, width: 18 },
    { col: 4, key: 'latinName', header: 'ឈ្មោះជាភាសាអង់គ្លេស (Name in English)', width: 24 },
    { col: 5, key: 'gender', header: 'ភេទ (Gender) *', required: true, width: 12 },
    { col: 6, key: 'dob', header: 'ថ្ងៃខែឆ្នាំកំណើត (Date of birth)', width: 18 },
    { col: 7, key: 'nationality', header: 'សញ្ជាតិ (Nationality)', width: 15 },
    { col: 8, key: 'birthCertNo', header: 'លេខសំបុត្រកំណើត (Birth certificate number)', isText: true, width: 22 },
    { col: 9, key: 'phone', header: 'លេខទូរស័ព្ទ (Phone number)', isText: true, width: 18 },
    { col: 10, key: 'pob', header: 'ទីកន្លែងកំណើត (Place of birth)', width: 28 },
    { col: 11, key: 'address', header: 'អាសយដ្ឋានបច្ចុប្បន្ន (Current address)', width: 28 },
    { col: 12, key: 'grade', header: 'ថ្នាក់ទី (Grade) *', required: true, width: 14 },
    { col: 13, key: 'room', header: 'ថ្នាក់ (Room) *', required: true, width: 12 },
    { col: 14, key: 'stream', header: 'គន្លងសិក្សា (Stream)', width: 18 },
    { col: 15, key: 'studentType', header: 'ប្រភេទសិស្ស (Student type)', width: 18 },
    { col: 16, key: 'studentStatus', header: 'ស្ថានភាពសិស្ស (Student status)', width: 24 },
    { col: 17, key: 'dropoutReason', header: 'មូលហេតុបោះបង់ (Reason for leaving)', width: 22 },
    { col: 18, key: 'destinationSchoolType', header: 'ប្រភេទសាលាគោលដៅ (Destination school type)', width: 22 },
    { col: 19, key: 'destinationSchool', header: 'សាលាគោលដៅ (Destination school)', width: 24 },
    { col: 20, key: 'destinationSchoolCode', header: 'លេខកូដសាលាគោលដៅក្នុង SEMP (Destination school code)', isText: true, width: 22 },
    { col: 21, key: 'condition', header: 'លក្ខខណ្ឌ (Student condition)', width: 18 },
    { col: 22, key: 'primarySchool', header: 'សាលាបឋមសិក្សាដែលបានបញ្ចប់ (Primary school finished at)', width: 28 },
    { col: 23, key: 'attendedKindergarten', header: 'បានឆ្លងកាត់មត្តេយ្យសិក្សា (Attended kindergarten)', width: 18 },
    { col: 24, key: 'previousSchoolingNotes', header: 'កំណត់ចំណាំការសិក្សាពីមុន (Previous schooling notes)', width: 24 },
    { col: 25, key: 'indigenous', header: 'ជនជាតិដើមភាគតិច (Indigenous ethnic minority)', width: 20 },
    { col: 26, key: 'disability', header: 'ប្រភេទពិការភាព (Disability)', width: 22 },
    { col: 27, key: 'orphan', header: 'ស្ថានភាពកំព្រា (Orphan)', width: 18 },
    { col: 28, key: 'migration', header: 'ឪពុកម្តាយចំណាកស្រុក (Parent migration)', width: 22 },
    { col: 29, key: 'youthCouncilRole', header: 'តួនាទីក្នុងក្រុមប្រឹក្សាកុមារ-យុវជន (Child & youth council role)', width: 24 },
    { col: 30, key: 'pisa', header: 'ចូលរួមតេស្ត PISA (PISA test)', width: 22 },
    { col: 31, key: 'studyPlan', header: 'មានផែនការរៀនសូត្រប្រចាំឆ្នាំ (Study plan)', width: 18 },
    { col: 32, key: 'scholarship', header: 'អាហារូបករណ៍ (Scholarship)', width: 20 },
    { col: 33, key: 'fatherName', header: 'ឈ្មោះឪពុក (Father name)', width: 20 },
    { col: 34, key: 'fatherJob', header: 'មុខរបរឪពុក (Father occupation)', width: 18 },
    { col: 35, key: 'fatherPhone', header: 'លេខទូរស័ព្ទឪពុក (Father phone)', isText: true, width: 18 },
    { col: 36, key: 'fatherAddress', header: 'អាសយដ្ឋានឪពុក (Father address)', width: 24 },
    { col: 37, key: 'motherName', header: 'ឈ្មោះម្តាយ (Mother name)', width: 20 },
    { col: 38, key: 'motherJob', header: 'មុខរបរម្តាយ (Mother occupation)', width: 18 },
    { col: 39, key: 'motherPhone', header: 'លេខទូរស័ព្ទម្តាយ (Mother phone)', isText: true, width: 18 },
    { col: 40, key: 'motherAddress', header: 'អាសយដ្ឋានម្តាយ (Mother address)', width: 24 },
    { col: 41, key: 'parentsPob', header: 'ទីកន្លែងកំណើតឪពុកម្តាយ (Parents POB)', width: 24 },
    { col: 42, key: 'guardianOtherThanParents', header: 'អាណាព្យាបាលផ្សេងពីឪពុកម្តាយ (Guardian other than the parents)', width: 24 },
    { col: 43, key: 'guardianType', header: 'ប្រភេទអាណាព្យាបាល (Guardian type)', width: 18 },
    { col: 44, key: 'guardianName', header: 'ឈ្មោះអាណាព្យាបាល (Guardian name)', width: 20 },
    { col: 45, key: 'guardianGender', header: 'ភេទអាណាព្យាបាល (Guardian sex)', width: 14 },
    { col: 46, key: 'guardianJob', header: 'មុខរបរអាណាព្យាបាល (Guardian occupation)', width: 18 },
    { col: 47, key: 'guardianPhone', header: 'លេខទូរស័ព្ទអាណាព្យាបាល (Guardian phone)', isText: true, width: 18 },
    { col: 48, key: 'guardianAddress', header: 'អាសយដ្ឋានអាណាព្យាបាល (Guardian address)', width: 24 },
    { col: 49, key: 'emergencyContact', header: 'ឈ្មោះអ្នកទាក់ទងពេលអាសន្ន (Emergency contact)', width: 20 },
    { col: 50, key: 'emergencyPhone', header: 'ទូរស័ព្ទពេលអាសន្ន (Emergency phone)', isText: true, width: 18 },
    { col: 51, key: 'emergencyRelationship', header: 'ត្រូវជា (Relationship)', width: 16 },
    { col: 52, key: 'guardianPob', header: 'ទីកន្លែងកំណើតអាណាព្យាបាល (Guardian POB)', width: 24 },
    { col: 53, key: 'parentParticipation', header: 'ការចូលរួមរបស់ឪពុកម្តាយ/អាណាព្យាបាល (Parent/guardian involvement)', width: 24 },
    { col: 54, key: 'siblings', header: 'ចំនួនបងប្អូនបង្កើត (Biological siblings)', isInt: true, width: 16 },
    { col: 55, key: 'idPoor', header: 'ប័ណ្ណក្រីក្រ (Poor card)', width: 16 },
    { col: 56, key: 'familyIncome', header: 'ចំណូល/ខែ (Monthly income)', width: 16 },
    { col: 57, key: 'livingCondition', header: 'ស្ថានភាពរស់នៅ (Living status)', width: 24 },
    { col: 58, key: 'domesticViolence', header: 'អំពើហិង្សាក្នុងគ្រួសារ (Family violence)', width: 18 },
    { col: 59, key: 'familyShelter', header: 'ប្រភេទផ្ទះ (House type)', width: 20 },
    { col: 60, key: 'healthIssues', header: 'បញ្ហាសុខភាព (Health issues)', width: 18 },
    { col: 61, key: 'healthProvider', header: 'អ្នកផ្តល់ការព្យាបាល (Treatment provider)', width: 20 },
    { col: 62, key: 'pobProvince', header: 'ទីកន្លែងកំណើត · ខេត្ត/ក្រុង', width: 18 },
    { col: 63, key: 'pobDistrict', header: 'ទីកន្លែងកំណើត · ស្រុក/ខណ្ឌ', width: 18 },
    { col: 64, key: 'pobCommune', header: 'ទីកន្លែងកំណើត · ឃុំ/សង្កាត់', width: 18 },
    { col: 65, key: 'pobVillage', header: 'ទីកន្លែងកំណើត · ភូមិ', width: 18 },
    { col: 66, key: 'parentsPobProvince', header: 'ទីកន្លែងកំណើតឪពុកម្តាយ · ខេត្ត/ក្រុង', width: 18 },
    { col: 67, key: 'parentsPobDistrict', header: 'ទីកន្លែងកំណើតឪពុកម្តាយ · ស្រុក/ខណ្ឌ', width: 18 },
    { col: 68, key: 'parentsPobCommune', header: 'ទីកន្លែងកំណើតឪពុកម្តាយ · ឃុំ/សង្កាត់', width: 18 },
    { col: 69, key: 'parentsPobVillage', header: 'ទីកន្លែងកំណើតឪពុកម្តាយ · ភូមិ', width: 18 },
    { col: 70, key: 'guardianPobProvince', header: 'ទីកន្លែងកំណើតអាណាព្យាបាល · ខេត្ត/ក្រុង', width: 18 },
    { col: 71, key: 'guardianPobDistrict', header: 'ទីកន្លែងកំណើតអាណាព្យាបាល · ស្រុក/ខណ្ឌ', width: 18 },
    { col: 72, key: 'guardianPobCommune', header: 'ទីកន្លែងកំណើតអាណាព្យាបាល · ឃុំ/សង្កាត់', width: 18 },
    { col: 73, key: 'guardianPobVillage', header: 'ទីកន្លែងកំណើតអាណាព្យាបាល · ភូមិ', width: 18 },
    { col: 74, key: 'addrProvince', header: 'អាសយដ្ឋានបច្ចុប្បន្ន · ខេត្ត/ក្រុង', width: 18 },
    { col: 75, key: 'addrDistrict', header: 'អាសយដ្ឋានបច្ចុប្បន្ន · ស្រុក/ខណ្ឌ', width: 18 },
    { col: 76, key: 'addrCommune', header: 'អាសយដ្ឋានបច្ចុប្បន្ន · ឃុំ/សង្កាត់', width: 18 },
    { col: 77, key: 'addrVillage', header: 'អាសយដ្ឋានបច្ចុប្បន្ន · ភូមិ', width: 18 },
    { col: 78, key: 'fatherAddrProvince', header: 'អាសយដ្ឋានឪពុក · ខេត្ត/ក្រុង', width: 18 },
    { col: 79, key: 'fatherAddrDistrict', header: 'អាសយដ្ឋានឪពុក · ស្រុក/ខណ្ឌ', width: 18 },
    { col: 80, key: 'fatherAddrCommune', header: 'អាសយដ្ឋានឪពុក · ឃុំ/សង្កាត់', width: 18 },
    { col: 81, key: 'fatherAddrVillage', header: 'អាសយដ្ឋានឪពុក · ភូមិ', width: 18 },
    { col: 82, key: 'motherAddrProvince', header: 'អាសយដ្ឋានម្តាយ · ខេត្ត/ក្រុង', width: 18 },
    { col: 83, key: 'motherAddrDistrict', header: 'អាសយដ្ឋានម្តាយ · ស្រុក/ខណ្ឌ', width: 18 },
    { col: 84, key: 'motherAddrCommune', header: 'អាសយដ្ឋានម្តាយ · ឃុំ/សង្កាត់', width: 18 },
    { col: 85, key: 'motherAddrVillage', header: 'អាសយដ្ឋានម្តាយ · ភូមិ', width: 18 },
    { col: 86, key: 'guardianAddrProvince', header: 'អាសយដ្ឋានអាណាព្យាបាល · ខេត្ត/ក្រុង', width: 18 },
    { col: 87, key: 'guardianAddrDistrict', header: 'អាសយដ្ឋានអាណាព្យាបាល · ស្រុក/ខណ្ឌ', width: 18 },
    { col: 88, key: 'guardianAddrCommune', header: 'អាសយដ្ឋានអាណាព្យាបាល · ឃុំ/សង្កាត់', width: 18 },
    { col: 89, key: 'guardianAddrVillage', header: 'អាសយដ្ឋានអាណាព្យាបាល · ភូមិ', width: 18 },
    { col: 90, key: 'fatherLastName', header: 'គោត្តនាមឪពុក', width: 14 },
    { col: 91, key: 'fatherFirstName', header: 'នាមឪពុក', width: 16 },
    { col: 92, key: 'motherLastName', header: 'គោត្តនាមម្តាយ', width: 14 },
    { col: 93, key: 'motherFirstName', header: 'នាមម្តាយ', width: 16 },
    { col: 94, key: 'guardianLastName', header: 'គោត្តនាមអាណាព្យាបាល', width: 16 },
    { col: 95, key: 'guardianFirstName', header: 'នាមអាណាព្យាបាល', width: 16 }
  ];

  // Option lists matching "បញ្ជីជម្រើស" sheet
  const SLP_OPTION_COLUMNS = [
    { header: 'ភេទ', values: ['ប្រុស', 'ស្រី'] },
    { header: 'សញ្ជាតិ', values: ['ខ្មែរ', 'វៀតណាម', 'ថៃ', 'ឡាវ', 'ចិន', 'ផ្សេងៗ'] },
    { header: 'ថ្នាក់ទី', values: ['ថ្នាក់ទី 7', 'ថ្នាក់ទី 8', 'ថ្នាក់ទី 9', 'ថ្នាក់ទី 10', 'ថ្នាក់ទី 11', 'ថ្នាក់ទី 12'] },
    {
      header: 'ថ្នាក់',
      values: [
        '7A', '7B', '7C', '7D', '7E',
        '8A', '8B', '8C', '8D', '8E',
        '9A', '9B', '9C', '9D',
        '10A', '10B', '10C', '10D', '10E', '10F', '10G', '10H',
        '11A', '11B', '11C', '11D', '11E', '11F', '11G',
        '12A', '12B', '12C', '12D', '12E', '12F'
      ]
    },
    { header: 'គន្លងសិក្សា', values: ['វិទ្យាសាស្ត្រ', 'វិទ្យាសាស្ត្រសង្គម', 'គន្លងអប់រំ'] },
    { header: 'ប្រភេទសិស្ស', values: ['សិស្សចូលថ្មី', 'សិស្សឡើងថ្នាក់', 'ផ្ទេរចូល', 'ត្រួត', 'ចូលរៀនឡើងវិញ'] },
    {
      header: 'ស្ថានភាពសិស្ស',
      values: [
        'រៀនជាក់ស្ដែង (Active)', 'បោះបង់ (Dropped out)', 'ផ្ទេរចេញ (Transferred out)',
        'មរណភាព (Deceased)', 'បញ្ចប់ការសិក្សា (Completed)', 'បញ្ចប់ថ្នាក់ទី១២ មិនទាន់ជាប់សញ្ញាបត្រ'
      ]
    },
    {
      header: 'មូលហេតុបោះបង់',
      values: [
        'ខ្វះលទ្ធភាពសេដ្ឋកិច្ច', 'ធ្វើការ', 'ចំណាកស្រុក', 'រៀបការ', 'ផ្លូវឆ្ងាយ',
        'ឈឺ ឬសុខភាព', 'បញ្ហាគ្រួសារ', 'មិនចង់រៀន', 'ធ្លាក់ថ្នាក់', 'មូលហេតុផ្សេងៗ'
      ]
    },
    { header: 'ប្រភេទសាលាគោលដៅ', values: ['សាលាឯកជន', 'សាលាសាធារណៈ'] },
    { header: 'លក្ខខណ្ឌ', values: ['សិស្សដើមឆ្នាំ', 'សិស្សចូលបន្ថែម'] },
    { header: 'បានឆ្លងកាត់មត្តេយ្យសិក្សា', values: ['បាន', 'មិនបាន'] },
    {
      header: 'ជនជាតិដើមភាគតិច',
      values: [
        'មិនមាន', 'ព្នង', 'ទំពួន', 'គួយ', 'គ្រីង', 'ព្រៅ', 'ស្ទៀង', 'ចារាយ', 'សួយ', 'រដែ',
        'មិល', 'សំរែ', 'ព័រ', 'កាចក់', 'ស្អូច', 'កាវែត', 'លុន', 'ខ្មែរខិះ', 'ខោល', 'ខើញ',
        'ក្រោល', 'ចាម', 'ចុង', 'ប្រវ', 'រអង', 'ថ្មូន', 'ជនជាតិដើមផ្សេងទៀត'
      ]
    },
    {
      header: 'ប្រភេទពិការភាព',
      values: [
        'មិនមាន', 'ពិបាកក្នុងការធ្វើចលនា', 'ពិបាកក្នុងការស្ដាប់', 'ពិបាកក្នុងការនិយាយ',
        'ពិបាកក្នុងការមើល', 'ពិការសរីរាង្គខាងក្នុង', 'ពិការសតិបញ្ញា', 'ពិការផ្លូវចិត្ត', 'ពិការផ្សេងៗ'
      ]
    },
    { header: 'ស្ថានភាពកំព្រា', values: ['មិនមាន', 'កំព្រាឪពុក', 'កំព្រាម្តាយ', 'កំព្រាឪពុក និង ម្តាយ'] },
    { header: 'ឪពុកម្តាយចំណាកស្រុក', values: ['មិនមាន', 'ក្នុងខេត្ត', 'ខេត្តផ្សេងក្នុងប្រទេស', 'ក្រៅប្រទេស'] },
    { header: 'តួនាទីក្នុងក្រុមប្រឹក្សាកុមារ-យុវជន', values: ['មិនចូលរួម', 'សមាជិក', 'ប្រធាន / អនុប្រធាន', 'តួនាទីផ្សេងៗ'] },
    { header: 'ចូលរួមតេស្ត PISA', values: ['បានធ្វើតេស្ត', 'មិនបានចូលរួមធ្វើតេស្ត'] },
    { header: 'មានផែនការរៀនសូត្រប្រចាំឆ្នាំ', values: ['មាន', 'ទេ'] },
    {
      header: 'អាហារូបករណ៍',
      values: [
        'មិនមាន', 'អង្គការ UNICEF', 'ធនាគារអភិវឌ្ឍន៍អាស៊ី', 'ផ្តល់ដោយសហគមន៍',
        'អង្គការផ្សេងៗ', 'អាហារូបករណ៍ GEIP', 'កម្មវិធីអាហារូបករណ៍'
      ]
    },
    { header: 'មុខរបរឪពុក', values: ['កសិករ', 'អាជីវករ', 'មន្ត្រីរាជការ', 'កម្មករ', 'គ្រូបង្រៀន', 'សិស្ស/និស្សិត', 'មិនធ្វើការ', 'ផ្សេងៗ'] },
    { header: 'មុខរបរម្តាយ', values: ['កសិករ', 'អាជីវករ', 'មន្ត្រីរាជការ', 'កម្មករ', 'គ្រូបង្រៀន', 'សិស្ស/និស្សិត', 'មិនធ្វើការ', 'ផ្សេងៗ'] },
    { header: 'អាណាព្យាបាលផ្សេងពីឪពុកម្តាយ', values: ['មិនមាន', 'មានអាណាព្យាបាលផ្សេងពីឪពុកម្តាយ'] },
    { header: 'ប្រភេទអាណាព្យាបាល', values: ['សាច់ញាតិ', 'ស្នាក់នៅវត្តអារាម', 'មណ្ឌលកុមារកំព្រា'] },
    { header: 'ភេទអាណាព្យាបាល', values: ['ប្រុស', 'ស្រី'] },
    { header: 'មុខរបរអាណាព្យាបាល', values: ['កសិករ', 'អាជីវករ', 'មន្ត្រីរាជការ', 'កម្មករ', 'គ្រូបង្រៀន', 'សិស្ស/និស្សិត', 'មិនធ្វើការ', 'ផ្សេងៗ'] },
    { header: 'ត្រូវជា', values: ['ឪពុក', 'ម្តាយ', 'អាណាព្យាបាល', 'សាច់ញាតិ', 'ផ្សេងៗ'] },
    { header: 'ការចូលរួមរបស់ឪពុកម្តាយ/អាណាព្យាបាល', values: ['ចូលរួមប្រជុំប្រចាំខែ', 'ចូលរួមជួយកូន', 'ចូលរួមជួយគ្រូ', 'ចូលរួមកែលម្អថ្នាក់រៀន'] },
    { header: 'ប័ណ្ណក្រីក្រ', values: ['មិនមាន', 'ក្រ ១', 'ក្រ ២', 'ប័ណ្ណហានិភ័យ'] },
    { header: 'ចំណូល/ខែ', values: ['១០០$', '៣០០$', '៥០០$', '១,០០០$', '១,៥០០$', '២,០០០$', '៣,០០០$', '៥,០០០$', '១០,០០០$', 'លើសពី ១០,០០០$'] },
    { header: 'ស្ថានភាពរស់នៅ', values: ['ជាមួយឪពុក និង ម្តាយ', 'ជាមួយឪពុក', 'ជាមួយម្តាយ', 'ជាមួយអាណាព្យាបាល', 'ជាមួយសាច់ញាតិ'] },
    { header: 'អំពើហិង្សាក្នុងគ្រួសារ', values: ['មិនមាន', 'មានម្តងម្កាល', 'មានញឹកញាប់'] },
    { header: 'ប្រភេទផ្ទះ', values: ['ផ្ទះថ្ម', 'ផ្ទះវីឡា', 'ផ្ទះឈើ', 'ផ្ទះឈើប្រកស្លឹក', 'ផ្ទះជួល', 'ខុនដូ', 'ស្នាក់នៅជាមួយញាតិមិត្ត'] },
    { header: 'បញ្ហាសុខភាព', values: ['សុខភាពល្អ', 'ឈឺម្តងម្កាល', 'មានជំងឺប្រចាំកាយ'] },
    { header: 'អ្នកផ្តល់ការព្យាបាល', values: ['មិនមាន', 'គ្រួសារសាច់ញាតិ', 'សហគមន៍', 'អង្គការ', 'កម្មវិធីរដ្ឋាភិបាល', 'ខ្លួនឯង', 'ប.ស.ស'] }
  ];

  const SLP_EXAMPLE_ROW_1 = [
    'ឧទាហរណ៍ ១', 'សុខ', 'ដារ៉ា', 'SOK VANNA', 'ប្រុស', '15/03/2013', 'ខ្មែរ', '', '012345678', '', '',
    'ថ្នាក់ទី 7', '7A', '', 'សិស្សចូលថ្មី', 'រៀនជាក់ស្ដែង (Active)', 'ខ្វះលទ្ធភាពសេដ្ឋកិច្ច', 'សាលាឯកជន', '', '',
    'សិស្សដើមឆ្នាំ', '', 'បាន', '', 'មិនមាន', 'មិនមាន', 'មិនមាន', 'មិនមាន', 'មិនចូលរួម', 'បានធ្វើតេស្ត',
    'មាន', 'មិនមាន', 'សុខ សំណាង', 'កសិករ', '012345678', '', 'កែវ ស្រីមុំ', 'កសិករ', '012345678', '',
    '', 'មិនមាន', 'សាច់ញាតិ', '', 'ប្រុស', 'កសិករ', '012345678', '', '', '012345678', 'ឪពុក', '',
    'ចូលរួមប្រជុំប្រចាំខែ', 1, 'មិនមាន', '១០០$', 'ជាមួយឪពុក និង ម្តាយ', 'មិនមាន', 'ផ្ទះថ្ម', 'សុខភាពល្អ', 'មិនមាន'
  ];

  const SLP_EXAMPLE_ROW_2 = [
    'ឧទាហរណ៍ ២', 'ចាន់', 'ស្រីនិច', 'CHAN SOPHEA', 'ប្រុស', '02/11/2012', 'ខ្មែរ', '', '098765432', '', '',
    'ថ្នាក់ទី 7', '7A', '', 'សិស្សចូលថ្មី', 'រៀនជាក់ស្ដែង (Active)', 'ខ្វះលទ្ធភាពសេដ្ឋកិច្ច', 'សាលាឯកជន', '', '',
    'សិស្សដើមឆ្នាំ', '', 'បាន', '', 'មិនមាន', 'មិនមាន', 'មិនមាន', 'មិនមាន', 'មិនចូលរួម', 'បានធ្វើតេស្ត',
    'មាន', 'មិនមាន', 'ចាន់ ធី', 'កសិករ', '098765432', '', 'លី សុខា', 'កសិករ', '098765432', '',
    '', 'មិនមាន', 'សាច់ញាតិ', '', 'ប្រុស', 'កសិករ', '098765432', '', '', '098765432', 'ឪពុក', '',
    'ចូលរួមប្រជុំប្រចាំខែ', 0, 'មិនមាន', '១០០$', 'ជាមួយឪពុក និង ម្តាយ', 'មិនមាន', 'ផ្ទះថ្ម', 'សុខភាពល្អ', 'មិនមាន'
  ];

  const SLP_INSTRUCTIONS_ROWS = [
    ['សេចក្តីណែនាំអំពីការបំពេញទិន្នន័យសិស្ស', '', '', ''],
    ['', '', '', ''],
    ['១. ម្នាក់មួយជួរ ចាប់ពីជួរទី ៤។ ជួរទី ២–៣ ជាឧទាហរណ៍ (មិននាំចូល)។', '', '', ''],
    ['២. ជួរឈរ * ត្រូវបំពេញ៖ អត្តលេខសិស្ស · នាមត្រកូល · នាមខ្លួន · ភេទ · ថ្នាក់ទី · ថ្នាក់។', '', '', ''],
    ['៣. ថ្ងៃខែឆ្នាំ៖ ថ្ងៃ/ខែ/ឆ្នាំ (15/03/2013)។ ជម្រើស៖ ចម្លងពីសន្លឹក «បញ្ជីជម្រើស»។', '', '', ''],
    ['៤. លេខសម្គាល់មួយ សម្រាប់សិស្សម្នាក់។ លេខដែលមានរួច នឹងធ្វើបច្ចុប្បន្នភាពសិស្សនោះ។', '', '', ''],
    ['', '', '', ''],
    ['ជួរឈរ', 'ចាំបាច់', 'របៀបសរសេរ', 'ឧទាហរណ៍'],
    ['អត្តលេខសិស្ស (Student ID) *', 'ចាំបាច់', '', '0001'],
    ['នាមត្រកូល (Last name) *', 'ចាំបាច់', '', 'សុខ'],
    ['នាមខ្លួន (First name) *', 'ចាំបាច់', '', 'ដារ៉ា'],
    ['ឈ្មោះជាភាសាអង់គ្លេស (Name in English)', 'ស្រេចចិត្ត', '', 'SOK VANNA'],
    ['ភេទ (Gender) *', 'ចាំបាច់', 'មួយក្នុងចំណោម៖ ប្រុស · ស្រី', 'ប្រុស'],
    ['ថ្ងៃខែឆ្នាំកំណើត (Date of birth)', 'ស្រេចចិត្ត', 'ថ្ងៃ/ខែ/ឆ្នាំ ឧ. 15/03/2012', '15/03/2013'],
    ['សញ្ជាតិ (Nationality)', 'ស្រេចចិត្ត', 'មួយក្នុងចំណោម៖ ខ្មែរ · វៀតណាម · ថៃ · ឡាវ · ចិន · ផ្សេងៗ', 'ខ្មែរ'],
    ['លេខសំបុត្រកំណើត (Birth certificate number)', 'ស្រេចចិត្ត', '', ''],
    ['លេខទូរស័ព្ទ (Phone number)', 'ស្រេចចិត្ត', 'លេខទូរស័ព្ទ ឧ. 012345678 (រក្សាលេខ 0 ខាងមុខ)', '012345678'],
    ['ទីកន្លែងកំណើត (Place of birth)', 'ស្រេចចិត្ត', '', ''],
    ['អាសយដ្ឋានបច្ចុប្បន្ន (Current address)', 'ស្រេចចិត្ត', '', ''],
    ['ថ្នាក់ទី (Grade) *', 'ចាំបាច់', 'ប្តូរកម្រិតថ្នាក់ = ប្តូរថ្នាក់ក្នុងឆ្នាំសិក្សានេះ', 'ថ្នាក់ទី 7'],
    ['ថ្នាក់ (Room) *', 'ចាំបាច់', 'ថ្នាក់បើករបស់សាលា · ប្តូរថ្នាក់រក្សាប្រវត្តិ', '7A'],
    ['គន្លងសិក្សា (Stream)', 'ស្រេចចិត្ត', 'ចាំបាច់ថ្នាក់ទី ១១–១២ · ថ្នាក់ទី ១០ ជាជម្រើស', 'វិទ្យាសាស្ត្រ'],
    ['ប្រភេទសិស្ស (Student type)', 'ស្រេចចិត្ត', 'មួយក្នុងចំណោម៖ សិស្សចូលថ្មី · សិស្សឡើងថ្នាក់ · ផ្ទេរចូល · ត្រួត · ចូលរៀនឡើងវិញ', 'សិស្សចូលថ្មី'],
    ['ស្ថានភាពសិស្ស (Student status)', 'ស្រេចចិត្ត', 'មួយក្នុងចំណោម៖ រៀនជាក់ស្ដែង (Active) · បោះបង់ (Dropped out) · ផ្ទេរចេញ (Transferred out) · មរណភាព (Deceased) · បញ្ចប់ការសិក្សា (Completed) · បញ្ចប់ថ្នាក់ទី១២ មិនទាន់ជាប់សញ្ញាបត្រ', 'រៀនជាក់ស្ដែង (Active)']
  ];

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------

  function khmerDigitsToLatin(str) {
    const map = { '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4', '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9' };
    return String(str || '').replace(/[០-៩]/g, d => map[d] || d);
  }

  function splitKhmerName(fullName) {
    const clean = String(fullName || '').trim().replace(/\s+/g, ' ');
    if (!clean) return { lastName: '', firstName: '' };
    const parts = clean.split(' ');
    return {
      lastName: parts[0] || '',
      firstName: parts.slice(1).join(' ') || ''
    };
  }

  function normalizeHeaderToken(h) {
    return String(h || '')
      .replace(/\s+/g, ' ')
      .replace(/\*/g, '')
      .trim()
      .toLowerCase();
  }

  function getExcelJsCellText(cell) {
    if (!cell || cell.value === null || cell.value === undefined) return '';
    const v = cell.value;
    if (v instanceof Date) {
      const dd = String(v.getUTCDate()).padStart(2, '0');
      const mm = String(v.getUTCMonth() + 1).padStart(2, '0');
      const yyyy = v.getUTCFullYear();
      return `${dd}/${mm}/${yyyy}`;
    }
    if (typeof v === 'object') {
      if (Array.isArray(v.richText)) {
        return v.richText.map(rt => rt.text || '').join('').trim();
      }
      if (v.text !== undefined) return String(v.text || '').trim();
      if (v.result !== undefined) {
        if (v.result instanceof Date) {
          const dd = String(v.result.getUTCDate()).padStart(2, '0');
          const mm = String(v.result.getUTCMonth() + 1).padStart(2, '0');
          const yyyy = v.result.getUTCFullYear();
          return `${dd}/${mm}/${yyyy}`;
        }
        return String(v.result ?? '').trim();
      }
      if (v.hyperlink !== undefined) return String(v.hyperlink || '').trim();
    }
    return String(v).trim();
  }

  function buildSlpHeaderColMap(headerCells, oneBased = true) {
    const colMap = {};
    const usedCols = new Set();
    const normalizedHeaders = headerCells.map((h, i) => {
      const normH = normalizeHeaderToken(h);
      return {
        colIndex: oneBased ? i + 1 : i,
        normH,
        prefixH: normH.split('(')[0].trim()
      };
    });

    // Pass 1: Exact normalized header or exact Khmer prefix before '(' (prevents 'ថ្នាក់' matching 'ថ្នាក់ទី')
    for (const item of normalizedHeaders) {
      if (!item.normH) continue;
      for (const def of SLP_COLUMNS) {
        if (colMap[def.key] !== undefined) continue;
        const normDef = normalizeHeaderToken(def.header);
        const prefixDef = normDef.split('(')[0].trim();
        if (item.normH === normDef || (prefixDef && item.prefixH === prefixDef)) {
          colMap[def.key] = item.colIndex;
          usedCols.add(item.colIndex);
          break;
        }
      }
    }

    // Pass 2: Longest-prefix boundary-safe fallback for any remaining unmatched columns
    const remainingDefs = SLP_COLUMNS
      .filter(def => colMap[def.key] === undefined)
      .sort((a, b) => normalizeHeaderToken(b.header).split('(')[0].trim().length - normalizeHeaderToken(a.header).split('(')[0].trim().length);

    for (const def of remainingDefs) {
      const prefixDef = normalizeHeaderToken(def.header).split('(')[0].trim();
      if (!prefixDef) continue;
      for (const item of normalizedHeaders) {
        if (!item.normH || usedCols.has(item.colIndex)) continue;
        if (item.normH === prefixDef || item.normH.startsWith(prefixDef + ' ') || item.normH.startsWith(prefixDef + '(')) {
          colMap[def.key] = item.colIndex;
          usedCols.add(item.colIndex);
          break;
        }
      }
    }

    return colMap;
  }

  function isSlpActiveActualStudent(app, stu) {
    if (!stu || typeof stu !== 'object' || stu.isDeleted) return false;
    if (typeof app.isIncompleteLateStudent === 'function' && app.isIncompleteLateStudent(stu)) return false;
    const hasName = Boolean(String(stu.khmerName || `${stu.lastName || ''} ${stu.firstName || ''}`).trim());
    if (!hasName) return false;
    if (typeof app.isGuestStudent === 'function' && app.isGuestStudent(stu)) return false;

    const isLeaveText = (val) => {
      if (!val) return false;
      const low = val.toLowerCase();
      return (
        val.includes('ឈប់រៀន') ||
        val.includes('បោះបង់') ||
        val.includes('ផ្ទេរចេញ') ||
        val.includes('ទៅសាលាផ្សេង') ||
        val.includes('មរណភាព') ||
        val.includes('ដកបេក្ខភាព') ||
        val.includes('បញ្ចប់ការសិក្សា') ||
        val.includes('បញ្ចប់ថ្នាក់ទី១២') ||
        low.includes('dropped out') ||
        low.includes('transferred out') ||
        low.includes('deceased') ||
        low.includes('completed')
      );
    };

    const st = String(stu.studentStatus || '').trim();
    const legacySt = String(stu.status || '').trim();
    if (isLeaveText(st) || isLeaveText(legacySt)) return false;
    return true;
  }

  function parseGradeAndRoom(rawClass) {
    const clean = khmerDigitsToLatin(String(rawClass || '').trim());
    if (!clean) return { grade: '', room: '' };
    const m = clean.match(/(?:ថ្នាក់ទី\s*)?(7|8|9|10|11|12)[\s\-]*([A-Za-zក-អ0-9]*)/i);
    if (!m) return { grade: '', room: clean };
    const num = m[1];
    const sec = (m[2] || '').trim().toUpperCase();
    return {
      grade: `ថ្នាក់ទី ${num}`,
      room: sec ? `${num}${sec}` : ''
    };
  }

  function resolveGeoParts({ provinceCode, districtCode, communeCode, villageCode, rawAddress }) {
    const helper = window.CambodiaGeoHelper;
    if (!helper) return { province: '', district: '', commune: '', village: '' };

    let pCode = provinceCode || '';
    let dCode = districtCode || '';
    let cmCode = communeCode || '';
    let vCode = villageCode || '';

    if ((!pCode || !dCode) && rawAddress) {
      const parsed = helper.parseAddressString(String(rawAddress));
      if (parsed) {
        pCode = pCode || parsed.provinceCode;
        dCode = dCode || parsed.districtCode;
        cmCode = cmCode || parsed.communeCode;
        vCode = vCode || parsed.villageCode;
      }
    }

    const pObj = pCode ? helper.findProvinceByCode(pCode) : null;
    const dObj = dCode ? helper.findDistrictByCode(dCode) : null;
    const cmObj = cmCode ? helper.findCommuneByCode(cmCode) : null;
    let vName = '';
    if (cmCode && vCode) {
      const villages = helper.getVillages(cmCode) || [];
      const vFound = villages.find(v => String(v.code) === String(vCode));
      if (vFound) vName = vFound.name || '';
    }

    return {
      province: pObj ? String(pObj.n || '').replace(/^(ខេត្ត|រាជធានី)/, '').trim() : '',
      district: dObj ? String(dObj.n || '').trim() : '',
      commune: cmObj ? String(cmObj.n || '').trim() : '',
      village: vName
    };
  }

  function mapSmsStudentTypeToSlp(val) {
    const v = String(val || '').trim();
    if (!v) return '';
    if (v.includes('ចូលថ្មី')) return 'សិស្សចូលថ្មី';
    if (v.includes('ចាស់') || v.includes('ឡើងថ្នាក់')) return 'សិស្សឡើងថ្នាក់';
    if (v.includes('ផ្ទេរចូល')) return 'ផ្ទេរចូល';
    if (v.includes('ត្រួត')) return 'ត្រួត';
    if (v.includes('ឡើងវិញ')) return 'ចូលរៀនឡើងវិញ';
    return v;
  }

  function mapSlpStudentTypeToSms(val) {
    const v = String(val || '').trim();
    if (!v) return 'សិស្សចាស់';
    if (v.includes('ចូលថ្មី')) return 'សិស្សចូលថ្មី';
    if (v.includes('ឡើងថ្នាក់')) return 'សិស្សចាស់';
    if (v.includes('ផ្ទេរចូល')) return 'សិស្សផ្ទេរចូល';
    if (v === 'ត្រួត' || v.includes('ត្រួត')) return 'សិស្សត្រួតថ្នាក់';
    return v;
  }

  function mapSmsStatusToSlp(val, defaultVal) {
    const v = String(val || '').trim();
    if (!v) return defaultVal || '';
    if (v.includes('រៀនជាក់ស្ដែង') || v.includes('រៀនជាក់ស្តែង') || v.includes('កំពុងរៀន') || /active/i.test(v)) {
      return 'រៀនជាក់ស្ដែង (Active)';
    }
    if (v.includes('បោះបង់') || /drop/i.test(v)) return 'បោះបង់ (Dropped out)';
    if (v.includes('ផ្ទេរចេញ') || v.includes('សាលាផ្សេង') || /transfer/i.test(v)) return 'ផ្ទេរចេញ (Transferred out)';
    if (v.includes('មរណ') || /deceas/i.test(v)) return 'មរណភាព (Deceased)';
    if (v.includes('បញ្ចប់ថ្នាក់ទី១២')) return 'បញ្ចប់ថ្នាក់ទី១២ មិនទាន់ជាប់សញ្ញាបត្រ';
    if (v.includes('បញ្ចប់ការសិក្សា') || /complet/i.test(v)) return 'បញ្ចប់ការសិក្សា (Completed)';
    return v;
  }

  function mapSlpStatusToSms(val) {
    const v = String(val || '').trim();
    if (!v) return 'រៀនជាក់ស្តែង';
    if (/active/i.test(v) || v.includes('រៀនជាក់ស្ដែង') || v.includes('រៀនជាក់ស្តែង')) return 'រៀនជាក់ស្តែង';
    if (/drop/i.test(v) || v.includes('បោះបង់')) return 'បោះបង់';
    if (/transfer/i.test(v) || v.includes('ផ្ទេរចេញ')) return 'ផ្ទេរចេញ';
    if (/deceas/i.test(v) || v.includes('មរណ')) return 'មរណភាព';
    return v;
  }

  function mapSmsIndigenousToSlp(val) {
    const v = String(val || '').trim();
    if (!v || v === 'មិនមាន' || v === 'គ្មាន') return 'មិនមាន';
    const valid = SLP_OPTION_COLUMNS.find(c => c.header === 'ជនជាតិដើមភាគតិច')?.values || [];
    if (valid.includes(v)) return v;
    if (v.includes('ពូនង') || v.includes('ព្នង')) return 'ព្នង';
    if (v.includes('គួយ')) return 'គួយ';
    if (v.includes('គ្រឹង') || v.includes('គ្រីង')) return 'គ្រីង';
    if (v.includes('ចារ៉ាយ') || v.includes('ចារាយ')) return 'ចារាយ';
    if (v === 'ផ្សេងៗ') return 'ជនជាតិដើមផ្សេងទៀត';
    return v;
  }

  function mapSmsDisabilityToSlp(val) {
    const v = String(val || '').trim();
    if (!v || v === 'មិនមាន' || v === 'គ្មាន') return 'មិនមាន';
    const valid = SLP_OPTION_COLUMNS.find(c => c.header === 'ប្រភេទពិការភាព')?.values || [];
    if (valid.includes(v)) return v;
    if (v.includes('ថ្លង់') || v.includes('ស្ដាប់') || v.includes('ស្តាប់')) return 'ពិបាកក្នុងការស្ដាប់';
    if (v.includes('ភ្នែក') || v.includes('មើល')) return 'ពិបាកក្នុងការមើល';
    if (v.includes('និយាយ')) return 'ពិបាកក្នុងការនិយាយ';
    if (v.includes('អវយវៈ') || v.includes('ចលនា')) return 'ពិបាកក្នុងការធ្វើចលនា';
    if (v.includes('បញ្ញា') || v.includes('ស្មារតី')) return 'ពិការសតិបញ្ញា';
    if (v.includes('ផ្លូវចិត្ត')) return 'ពិការផ្លូវចិត្ត';
    if (v === 'ផ្សេងៗ') return 'ពិការផ្សេងៗ';
    return v;
  }

  function mapSmsOrphanToSlp(val) {
    const v = String(val || '').trim();
    if (!v || v === 'មិនមាន' || v === 'គ្មាន') return 'មិនមាន';
    if (v.includes('ទាំងពីរ') || (v.includes('ឪពុក') && v.includes('ម្តាយ'))) return 'កំព្រាឪពុក និង ម្តាយ';
    if (v.includes('ឪពុក')) return 'កំព្រាឪពុក';
    if (v.includes('ម្តាយ') || v.includes('ម្ដាយ')) return 'កំព្រាម្តាយ';
    return v;
  }

  function mapSmsYouthCouncilToSlp(val) {
    const v = String(val || '').trim();
    if (!v || v === 'គ្មាន' || v === 'មិនមាន' || v === 'មិនចូលរួម') return 'មិនចូលរួម';
    if (v === 'ប្រធាន' || v === 'អនុប្រធាន' || v.includes('ប្រធាន')) return 'ប្រធាន / អនុប្រធាន';
    if (v === 'សមាជិក') return 'សមាជិក';
    return 'តួនាទីផ្សេងៗ';
  }

  function mapSmsScholarshipToSlp(val) {
    const v = String(val || '').trim();
    if (!v || v === 'មិនមាន' || v === 'គ្មាន') return 'មិនមាន';
    const valid = SLP_OPTION_COLUMNS.find(c => c.header === 'អាហារូបករណ៍')?.values || [];
    if (valid.includes(v)) return v;
    if (v.includes('GEIP')) return 'អាហារូបករណ៍ GEIP';
    if (v.includes('UNICEF')) return 'អង្គការ UNICEF';
    if (v.includes('រដ្ឋ')) return 'កម្មវិធីអាហារូបករណ៍';
    if (v.includes('អង្គការ')) return 'អង្គការផ្សេងៗ';
    return v;
  }

  function mapSmsPoorCardToSlp(val) {
    const v = String(val || '').trim();
    if (!v || v === 'មិនមាន' || v === 'គ្មាន') return 'មិនមាន';
    if (v === 'ក្រ១' || v.includes('ក្រ ១') || v.includes('ក្រ១')) return 'ក្រ ១';
    if (v === 'ក្រ២' || v.includes('ក្រ ២') || v.includes('ក្រ២')) return 'ក្រ ២';
    if (v.includes('ហានិភ័យ')) return 'ប័ណ្ណហានិភ័យ';
    return v;
  }

  function mapSmsIncomeToSlp(val) {
    const v = String(val || '').trim();
    if (!v) return '';
    const valid = SLP_OPTION_COLUMNS.find(c => c.header === 'ចំណូល/ខែ')?.values || [];
    if (valid.includes(v)) return v;
    const latin = khmerDigitsToLatin(v).replace(/[,$\s]/g, '');
    const num = parseFloat(latin);
    if (!isFinite(num) || num <= 0) return '';
    if (num <= 100) return '១០០$';
    if (num <= 300) return '៣០០$';
    if (num <= 500) return '៥០០$';
    if (num <= 1000) return '១,០០០$';
    if (num <= 1500) return '១,៥០០$';
    if (num <= 2000) return '២,០០០$';
    if (num <= 3000) return '៣,០០០$';
    if (num <= 5000) return '៥,០០០$';
    if (num <= 10000) return '១០,០០០$';
    return 'លើសពី ១០,០០០$';
  }

  function mapSmsLivingToSlp(val) {
    const v = String(val || '').trim();
    if (!v) return '';
    if (v.includes('ឪពុក') && (v.includes('ម្តាយ') || v.includes('ម្ដាយ'))) return 'ជាមួយឪពុក និង ម្តាយ';
    if (v.includes('ឪពុក')) return 'ជាមួយឪពុក';
    if (v.includes('ម្តាយ') || v.includes('ម្ដាយ')) return 'ជាមួយម្តាយ';
    if (v.includes('អាណាព្យាបាល')) return 'ជាមួយអាណាព្យាបាល';
    if (v.includes('សាច់ញាតិ') || v.includes('ជីដូន') || v.includes('ញាតិ')) return 'ជាមួយសាច់ញាតិ';
    return v;
  }

  function mapSmsHealthToSlp(val) {
    const v = String(val || '').trim();
    if (!v) return '';
    if (v === 'ធម្មតា' || v.includes('សុខភាពល្អ')) return 'សុខភាពល្អ';
    if (v.includes('ម្តងម្កាល') || v.includes('ញឹកញាប់')) return 'ឈឺម្តងម្កាល';
    if (v.includes('ប្រចាំកាយ')) return 'មានជំងឺប្រចាំកាយ';
    return v;
  }

  function mapSmsHouseTypeToSlp(val) {
    const v = String(val || '').trim();
    if (!v) return '';
    const valid = SLP_OPTION_COLUMNS.find(c => c.header === 'ប្រភេទផ្ទះ')?.values || [];
    if (valid.includes(v)) return v;
    if (v.includes('វីឡា')) return 'ផ្ទះវីឡា';
    if (v.includes('ថ្ម')) return 'ផ្ទះថ្ម';
    if (v.includes('ស្លឹក')) return 'ផ្ទះឈើប្រកស្លឹក';
    if (v.includes('ឈើ')) return 'ផ្ទះឈើ';
    if (v.includes('ជួល')) return 'ផ្ទះជួល';
    if (v.includes('ខុនដូ')) return 'ខុនដូ';
    if (v.includes('ស្នាក់នៅ')) return 'ស្នាក់នៅជាមួយញាតិមិត្ត';
    return v;
  }

  function extractSiblingsInt(val) {
    const clean = khmerDigitsToLatin(String(val || '').trim());
    if (!clean) return '';
    const m = clean.match(/^\d+/);
    if (!m) return '';
    const n = parseInt(m[0], 10);
    return isFinite(n) ? n : '';
  }

  // --------------------------------------------------------------------------
  // Initialization & Modal Bindings
  // --------------------------------------------------------------------------

  AppProto.initSlpManagerModule = function () {
    if (this._slpInitialized) return;
    this._slpInitialized = true;

    this.slpTemplateBuffer = null;
    this.slpTemplateFileName = '';
    this.slpTemplateHeaderColMap = null; // key -> 1-based col index
    this.slpTemplateValidRooms = null;   // Set of valid rooms from "បញ្ជីជម្រើស"
    this.slpParsedImportStudents = [];

    const btnOpen = document.getElementById('btnOpenSlpManagerModal');
    const modal = document.getElementById('slpManagerModal');
    const btnClose = document.getElementById('btnCloseSlpManagerModal');
    const btnCancel = document.getElementById('btnCancelSlpModal');
    const btnCancelImport = document.getElementById('btnCancelSlpImportModal');

    if (btnOpen) {
      btnOpen.addEventListener('click', () => this.openSlpManagerModal());
    }
    if (btnClose) {
      btnClose.addEventListener('click', () => this.closeSlpManagerModal());
    }
    if (btnCancel) {
      btnCancel.addEventListener('click', () => this.closeSlpManagerModal());
    }
    if (btnCancelImport) {
      btnCancelImport.addEventListener('click', () => this.closeSlpManagerModal());
    }
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeSlpManagerModal();
      });
    }

    // Tab switching
    const modeTabs = document.querySelectorAll('#slpModeTabs .slp-mode-tab');
    modeTabs.forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        const target = tabBtn.getAttribute('data-slp-tab');
        this.switchSlpModalTab(target);
      });
    });

    // Template dropzone (Tab 1)
    const tplDropzone = document.getElementById('slpTemplateDropzone');
    const tplInput = document.getElementById('slpTemplateFileInput');
    const btnClearTpl = document.getElementById('btnSlpClearTemplate');

    if (tplDropzone && tplInput) {
      tplDropzone.addEventListener('click', () => tplInput.click());
      tplDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        tplDropzone.classList.add('dragover');
      });
      tplDropzone.addEventListener('dragleave', () => tplDropzone.classList.remove('dragover'));
      tplDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        tplDropzone.classList.remove('dragover');
        if (e.dataTransfer?.files?.length) {
          this.handleSlpTemplateFileSelect(e.dataTransfer.files[0]);
        }
      });
      tplInput.addEventListener('change', (e) => {
        if (e.target.files?.length) {
          this.handleSlpTemplateFileSelect(e.target.files[0]);
        }
      });
    }
    if (btnClearTpl) {
      btnClearTpl.addEventListener('click', () => {
        this.clearSlpTemplateFile();
      });
    }

    // Options change -> re-render preview
    ['slpExportScope', 'slpStudentFilterMode', 'slpStudentIdSource', 'slpDefaultNationality', 'slpDefaultStatus', 'slpKeepExampleRows'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', () => this.renderSlpFillPreview());
      }
    });

    const btnDownloadBlank = document.getElementById('btnSlpDownloadBlankStd');
    if (btnDownloadBlank) {
      btnDownloadBlank.addEventListener('click', () => this.exportBlankSlpStandardTemplate());
    }

    const btnFillExport = document.getElementById('btnSlpFillAndExport');
    if (btnFillExport) {
      btnFillExport.addEventListener('click', () => this.executeSlpFillAndExport());
    }

    // Tab 2: Import filled SLP into SMS
    const impDropzone = document.getElementById('slpImportDropzone');
    const impInput = document.getElementById('slpImportFileInput');
    if (impDropzone && impInput) {
      impDropzone.addEventListener('click', () => impInput.click());
      impDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        impDropzone.classList.add('dragover');
      });
      impDropzone.addEventListener('dragleave', () => impDropzone.classList.remove('dragover'));
      impDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        impDropzone.classList.remove('dragover');
        if (e.dataTransfer?.files?.length) {
          this.handleSlpFilledImportFile(e.dataTransfer.files[0]);
        }
      });
      impInput.addEventListener('change', (e) => {
        if (e.target.files?.length) {
          this.handleSlpFilledImportFile(e.target.files[0]);
        }
      });
    }

    document.querySelectorAll('input[name="slpImportModeRadio"]').forEach(radio => {
      radio.addEventListener('change', () => {
        if (this.slpParsedImportStudents && this.slpParsedImportStudents.length > 0) {
          this.renderSlpImportPreview();
        }
      });
    });

    const btnConfirmImp = document.getElementById('btnConfirmSlpImportToSms');
    if (btnConfirmImp) {
      btnConfirmImp.addEventListener('click', () => this.confirmSlpImportToSms());
    }
  };

  AppProto.switchSlpModalTab = function (tabKey) {
    const tabs = document.querySelectorAll('#slpModeTabs .slp-mode-tab');
    tabs.forEach(btn => {
      const active = btn.getAttribute('data-slp-tab') === tabKey;
      btn.classList.toggle('active', active);
      btn.classList.toggle('btn-primary', active);
      btn.classList.toggle('btn-outline', !active);
    });
    const pane1 = document.getElementById('slpTabFillExport');
    const pane2 = document.getElementById('slpTabImportSms');
    if (pane1) pane1.style.display = tabKey === 'fill_export' ? 'block' : 'none';
    if (pane2) pane2.style.display = tabKey === 'import_sms' ? 'block' : 'none';
  };

  AppProto.openSlpManagerModal = function () {
    const modal = document.getElementById('slpManagerModal');
    if (!modal) return;

    // RBAC check: homeroom teacher only exports their allowed class, and cannot bulk import into SMS
    const isAdmin = typeof this.isAdminUser === 'function' ? this.isAdminUser() : true;
    const scopeSel = document.getElementById('slpExportScope');
    if (scopeSel) {
      const allOpt = scopeSel.querySelector('option[value="all"]');
      if (allOpt) {
        allOpt.hidden = !isAdmin;
        allOpt.disabled = !isAdmin;
        const activeTotal = (this.students || []).filter(s => isSlpActiveActualStudent(this, s)).length;
        allOpt.textContent = `សិស្សទាំងអស់ក្នុងប្រព័ន្ធ (រៀនជាក់ស្ដែង៖ ${activeTotal} នាក់)`;
      }
      if (!isAdmin) scopeSel.value = 'current';
    }
    const importTabBtn = document.querySelector('#slpModeTabs .slp-mode-tab[data-slp-tab="import_sms"]');
    if (importTabBtn) {
      importTabBtn.style.display = isAdmin ? '' : 'none';
    }

    this.switchSlpModalTab('fill_export');
    this.renderSlpFillPreview();
    modal.classList.add('open');
  };

  AppProto.closeSlpManagerModal = function () {
    const modal = document.getElementById('slpManagerModal');
    if (modal) modal.classList.remove('open');
  };

  AppProto.clearSlpTemplateFile = function () {
    this.slpTemplateBuffer = null;
    this.slpTemplateFileName = '';
    this.slpTemplateHeaderColMap = null;
    this.slpTemplateValidRooms = null;

    const input = document.getElementById('slpTemplateFileInput');
    if (input) input.value = '';
    const btnClear = document.getElementById('btnSlpClearTemplate');
    if (btnClear) btnClear.style.display = 'none';
    const status = document.getElementById('slpTemplateStatus');
    if (status) {
      status.innerHTML = `<span style="color: #0369a1;"><i class="ri-sparkling-line"></i> កំពុងប្រើទម្រង់គំរូ SLP ស្តង់ដារ ៩៥ ជួរឈរ (អាចនាំចូលឯកសារ .xlsx របស់សាលាផ្ទាល់បាន)</span>`;
    }
    this.renderSlpFillPreview();
  };

  AppProto.handleSlpTemplateFileSelect = async function (file) {
    if (!file) return;
    if (!/\.xlsx$/i.test(file.name)) {
      this.showToast('សូមជ្រើសរើសឯកសារ Excel (.xlsx) ទម្រង់ SLP!', 'error');
      return;
    }
    if (typeof ExcelJS === 'undefined') {
      this.showToast('បណ្ណាល័យ ExcelJS មិនទាន់ដំណើរការឡើយ!', 'error');
      return;
    }

    const statusEl = document.getElementById('slpTemplateStatus');
    try {
      const arrayBuffer = await file.arrayBuffer();
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(arrayBuffer.slice(0));

      const dataSheet = wb.getWorksheet('ទិន្នន័យ') || wb.worksheets[0];
      if (!dataSheet) {
        throw new Error('រកមិនឃើញសន្លឹកទិន្នន័យក្នុងឯកសារនេះទេ!');
      }

      // Build column map from Row 1 headers (1-based ExcelJS columns)
      const headerRow = dataSheet.getRow(1);
      const colCount = Math.max(dataSheet.columnCount || 0, SLP_COLUMNS.length);
      const headerCells = [];
      for (let c = 1; c <= colCount; c++) {
        headerCells.push(getExcelJsCellText(headerRow.getCell(c)));
      }
      const headerColMap = buildSlpHeaderColMap(headerCells, true);

      // Verify this looks like an SLP template (at least Student ID + Last name + First name + Grade/Room)
      const matchedCount = Object.keys(headerColMap).length;
      if (matchedCount < 5 || !headerColMap.studentId || !headerColMap.lastName) {
        throw new Error('ឯកសារនេះមិនមែនជាទម្រង់ SLP ត្រឹមត្រូវទេ (ខ្វះជួរឈរ អត្តលេខសិស្ស / នាមត្រកូល)!')
      }

      // Read "បញ្ជីជម្រើស" sheet for valid rooms if available
      let validRooms = null;
      const optSheet = wb.getWorksheet('បញ្ជីជម្រើស');
      if (optSheet) {
        const optHeaderRow = optSheet.getRow(1);
        let roomColIdx = -1;
        for (let c = 1; c <= (optSheet.columnCount || 40); c++) {
          const h = getExcelJsCellText(optHeaderRow.getCell(c));
          if (h === 'ថ្នាក់') {
            roomColIdx = c;
            break;
          }
        }
        if (roomColIdx > 0) {
          validRooms = new Set();
          for (let r = 2; r <= optSheet.rowCount; r++) {
            const val = getExcelJsCellText(optSheet.getRow(r).getCell(roomColIdx));
            if (val) validRooms.add(val.toUpperCase());
          }
        }
      }

      this.slpTemplateBuffer = arrayBuffer;
      this.slpTemplateFileName = file.name;
      this.slpTemplateHeaderColMap = headerColMap;
      this.slpTemplateValidRooms = validRooms;

      const btnClear = document.getElementById('btnSlpClearTemplate');
      if (btnClear) btnClear.style.display = '';
      if (statusEl) {
        const sheetNames = wb.worksheets.map(s => s.name).join(', ');
        statusEl.innerHTML = `<span style="color: #15803d; font-weight: 600;">
          <i class="ri-checkbox-circle-fill"></i> បានផ្ទុកទម្រង់៖ <strong>${this.escapeHtml(file.name)}</strong>
          (${matchedCount}/${SLP_COLUMNS.length} ជួរឈរ · សន្លឹក៖ ${this.escapeHtml(sheetNames)}${validRooms ? ` · បន្ទប់ក្នុងបញ្ជី៖ ${validRooms.size}` : ''})
        </span>`;
      }

      this.renderSlpFillPreview();
      this.showToast(`បានផ្ទុកទម្រង់ SLP "${file.name}" រួចរាល់!`, 'success');
    } catch (err) {
      if (statusEl) {
        statusEl.innerHTML = `<span style="color: #dc2626;"><i class="ri-error-warning-fill"></i> ${this.escapeHtml(err.message)}</span>`;
      }
      this.showToast(err.message || 'មិនអាចអានទម្រង់ SLP បានទេ!', 'error');
    }
  };

  AppProto.getSlpTargetStudents = function () {
    const scopeSel = document.getElementById('slpExportScope');
    const scope = scopeSel ? scopeSel.value : 'current';
    const filterMode = document.getElementById('slpStudentFilterMode')?.value || 'active_only';
    const isAdmin = typeof this.isAdminUser === 'function' ? this.isAdminUser() : true;

    let list = [];
    if (scope === 'all' && isAdmin) {
      list = [...(this.students || [])];
    } else {
      const curFiltered = typeof this.getFilteredStudents === 'function' ? this.getFilteredStudents() : [];
      list = curFiltered.length > 0
        ? curFiltered
        : (this.students || []).filter(s => typeof this.studentMatchesGrade === 'function' ? this.studentMatchesGrade(s, this.activeClass) : true);
    }

    if (filterMode === 'active_only') {
      list = list.filter(s => isSlpActiveActualStudent(this, s));
    }

    if (!isAdmin && typeof this.isClassAllowedForCurrentUser === 'function') {
      list = list.filter(s => this.isClassAllowedForCurrentUser(s.class));
    }

    return list;
  };

  AppProto.mapStudentToSlpRecord = function (stu) {
    const idMode = document.getElementById('slpStudentIdSource')?.value || 'id';
    const defaultNat = document.getElementById('slpDefaultNationality')?.value ?? 'ខ្មែរ';
    const defaultStatus = document.getElementById('slpDefaultStatus')?.value ?? 'រៀនជាក់ស្ដែង (Active)';

    let studentId = '';
    if (idMode === 'geip_then_id') studentId = String(stu.geipId || stu.id || '').trim();
    else if (idMode === 'id_then_geip') studentId = String(stu.id || stu.geipId || '').trim();
    else studentId = String(stu.id || '').trim();

    let lastName = String(stu.lastName || '').trim();
    let firstName = String(stu.firstName || '').trim();
    if (!lastName && !firstName && stu.khmerName) {
      const sp = splitKhmerName(stu.khmerName);
      lastName = sp.lastName;
      firstName = sp.firstName;
    }

    let gender = String(stu.gender || '').trim();
    if (/^(ប|ប្រុស|m|male)$/i.test(gender)) gender = 'ប្រុស';
    else if (/^(ស|ស្រី|f|female)$/i.test(gender)) gender = 'ស្រី';

    let dob = '';
    if (stu.dob) {
      const fmt = typeof this.formatReportDob === 'function' ? this.formatReportDob(stu.dob) : String(stu.dob);
      dob = fmt === '-' ? '' : fmt;
    }

    let { grade, room } = parseGradeAndRoom(stu.class || stu.newClass || '');
    if (!room && stu.newClass && stu.newClass !== stu.class) {
      const alt = parseGradeAndRoom(stu.newClass);
      grade = grade || alt.grade;
      room = alt.room;
    }
    if (!grade && stu.gradeLevel) {
      const gAlt = parseGradeAndRoom(stu.gradeLevel);
      grade = gAlt.grade;
    }
    const gradeNum = parseInt(khmerDigitsToLatin(grade).replace(/\D+/g, ''), 10);

    // Stream only for Grade 10-12 (required 11-12, optional 10); blank for 7-9
    let stream = '';
    if (gradeNum >= 10) {
      const ct = String(stu.classType || '').trim();
      if (ct === 'វិទ្យាសាស្ត្រ' || ct === 'វិទ្យាសាស្ត្រសង្គម' || ct === 'គន្លងអប់រំ') {
        stream = ct;
      }
    }

    const slpStatus = mapSmsStatusToSlp(stu.studentStatus || stu.status, defaultStatus);
    const isDroppedOut = slpStatus.includes('បោះបង់');
    const isTransferredOut = slpStatus.includes('ផ្ទេរចេញ');

    let pisa = '';
    const rawPisa = String(stu.pisa || '').trim();
    if (rawPisa) {
      if (rawPisa === '✓' || rawPisa === '✔' || rawPisa.includes('បានធ្វើ')) pisa = 'បានធ្វើតេស្ត';
      else if (rawPisa === '✖️' || rawPisa === '✖' || rawPisa === '×' || rawPisa.includes('មិនបាន')) pisa = 'មិនបានចូលរួមធ្វើតេស្ត';
      else pisa = rawPisa;
    }

    let studyPlan = '';
    const rawPlan = String(stu.studyPlan || '').trim();
    if (rawPlan) {
      studyPlan = (rawPlan === 'ទេ' || rawPlan === 'មិនមាន' || rawPlan === 'គ្មាន') ? 'ទេ' : 'មាន';
    }

    const fatherName = String(stu.fatherName || '').trim();
    const motherName = String(stu.motherName || '').trim();
    const guardianName = String(stu.guardian || '').trim();
    const fatherSplit = splitKhmerName(fatherName);
    const motherSplit = splitKhmerName(motherName);
    const guardianSplit = splitKhmerName(guardianName);

    const guardianOther = stu.guardianOtherThanParents
      ? String(stu.guardianOtherThanParents).trim()
      : (guardianName && guardianName !== fatherName && guardianName !== motherName ? 'មានអាណាព្យាបាលផ្សេងពីឪពុកម្តាយ' : 'មិនមាន');

    const pobGeo = resolveGeoParts({
      provinceCode: stu.pobProvinceCode,
      districtCode: stu.pobDistrictCode,
      communeCode: stu.pobCommuneCode,
      villageCode: stu.pobVillageCode,
      rawAddress: stu.birthPlace || stu.pob
    });
    const addrGeo = resolveGeoParts({
      provinceCode: stu.provinceCode,
      districtCode: stu.districtCode,
      communeCode: stu.communeCode,
      villageCode: stu.villageCode,
      rawAddress: stu.address
    });
    const parentsPobGeo = resolveGeoParts({ rawAddress: stu.parentsPob });
    const guardianPobGeo = resolveGeoParts({ rawAddress: stu.guardianPob });
    const fatherAddrGeo = resolveGeoParts({ rawAddress: stu.fatherAddress });
    const motherAddrGeo = resolveGeoParts({ rawAddress: stu.motherAddress });
    const guardianAddrGeo = resolveGeoParts({ rawAddress: stu.guardianAddress });

    const conditionRaw = String(stu.condition || '').trim();
    let condition = 'សិស្សដើមឆ្នាំ';
    if (conditionRaw.includes('បន្ថែម') || conditionRaw.includes('កណ្តាល')) condition = 'សិស្សចូលបន្ថែម';
    else if (conditionRaw) condition = conditionRaw === 'សិស្សផ្ញើ' ? 'សិស្សចូលបន្ថែម' : 'សិស្សដើមឆ្នាំ';

    const record = {
      studentId,
      lastName,
      firstName,
      latinName: String(stu.latinName || '').trim(),
      gender,
      dob,
      nationality: String(stu.nationality || defaultNat || '').trim(),
      birthCertNo: String(stu.birthCertNo || stu.birthCert || '').trim(),
      phone: String(stu.studentPhone || stu.phone || '').trim(),
      pob: String(stu.birthPlace || stu.pob || '').trim(),
      address: String(stu.address || '').trim(),
      grade,
      room,
      stream,
      studentType: mapSmsStudentTypeToSlp(stu.studentType) || 'សិស្សឡើងថ្នាក់',
      studentStatus: slpStatus,
      dropoutReason: isDroppedOut ? String(stu.dropoutReason || '').trim() : '',
      destinationSchoolType: isTransferredOut ? String(stu.destinationSchoolType || '').trim() : '',
      destinationSchool: isTransferredOut ? String(stu.destinationSchool || '').trim() : '',
      destinationSchoolCode: isTransferredOut ? String(stu.destinationSchoolCode || '').trim() : '',
      condition,
      primarySchool: String(stu.primarySchool || stu.previousSchool || '').trim(),
      attendedKindergarten: String(stu.attendedKindergarten || '').trim(),
      previousSchoolingNotes: String(stu.previousSchoolingNotes || stu.note || '').trim(),
      indigenous: mapSmsIndigenousToSlp(stu.indigenous),
      disability: mapSmsDisabilityToSlp(stu.disability),
      orphan: mapSmsOrphanToSlp(stu.orphan),
      migration: String(stu.migration || '').trim() || 'មិនមាន',
      youthCouncilRole: mapSmsYouthCouncilToSlp(stu.youthCouncilRole || stu.youthCouncil),
      pisa,
      studyPlan,
      scholarship: mapSmsScholarshipToSlp(stu.scholarship),
      fatherName,
      fatherJob: String(stu.fatherJob || '').trim(),
      fatherPhone: String(stu.fatherPhone || '').trim(),
      fatherAddress: String(stu.fatherAddress || '').trim(),
      motherName,
      motherJob: String(stu.motherJob || '').trim(),
      motherPhone: String(stu.motherPhone || '').trim(),
      motherAddress: String(stu.motherAddress || '').trim(),
      parentsPob: String(stu.parentsPob || '').trim(),
      guardianOtherThanParents: guardianOther,
      guardianType: String(stu.guardianType || '').trim(),
      guardianName,
      guardianGender: String(stu.guardianGender || '').trim(),
      guardianJob: String(stu.guardianJob || '').trim(),
      guardianPhone: String(stu.guardianPhone || stu.phone || '').trim(),
      guardianAddress: String(stu.guardianAddress || '').trim(),
      emergencyContact: String(stu.emergencyContact || guardianName || fatherName || motherName || '').trim(),
      emergencyPhone: String(stu.emergencyPhone || stu.phone || stu.fatherPhone || stu.motherPhone || '').trim(),
      emergencyRelationship: String(stu.emergencyRelationship || '').trim(),
      guardianPob: String(stu.guardianPob || '').trim(),
      parentParticipation: String(stu.parentParticipation || '').trim(),
      siblings: extractSiblingsInt(stu.siblings),
      idPoor: mapSmsPoorCardToSlp(stu.idPoor),
      familyIncome: mapSmsIncomeToSlp(stu.familyIncome),
      livingCondition: mapSmsLivingToSlp(stu.livingCondition),
      domesticViolence: String(stu.domesticViolence || '').trim() || 'មិនមាន',
      familyShelter: mapSmsHouseTypeToSlp(stu.familyShelter),
      healthIssues: mapSmsHealthToSlp(stu.healthIssues),
      healthProvider: String(stu.healthProvider || '').trim() || 'មិនមាន',
      pobProvince: pobGeo.province,
      pobDistrict: pobGeo.district,
      pobCommune: pobGeo.commune,
      pobVillage: pobGeo.village,
      parentsPobProvince: parentsPobGeo.province,
      parentsPobDistrict: parentsPobGeo.district,
      parentsPobCommune: parentsPobGeo.commune,
      parentsPobVillage: parentsPobGeo.village,
      guardianPobProvince: guardianPobGeo.province,
      guardianPobDistrict: guardianPobGeo.district,
      guardianPobCommune: guardianPobGeo.commune,
      guardianPobVillage: guardianPobGeo.village,
      addrProvince: addrGeo.province,
      addrDistrict: addrGeo.district,
      addrCommune: addrGeo.commune,
      addrVillage: addrGeo.village,
      fatherAddrProvince: fatherAddrGeo.province,
      fatherAddrDistrict: fatherAddrGeo.district,
      fatherAddrCommune: fatherAddrGeo.commune,
      fatherAddrVillage: fatherAddrGeo.village,
      motherAddrProvince: motherAddrGeo.province,
      motherAddrDistrict: motherAddrGeo.district,
      motherAddrCommune: motherAddrGeo.commune,
      motherAddrVillage: motherAddrGeo.village,
      guardianAddrProvince: guardianAddrGeo.province,
      guardianAddrDistrict: guardianAddrGeo.district,
      guardianAddrCommune: guardianAddrGeo.commune,
      guardianAddrVillage: guardianAddrGeo.village,
      fatherLastName: stu.fatherLastName || fatherSplit.lastName,
      fatherFirstName: stu.fatherFirstName || fatherSplit.firstName,
      motherLastName: stu.motherLastName || motherSplit.lastName,
      motherFirstName: stu.motherFirstName || motherSplit.firstName,
      guardianLastName: stu.guardianLastName || guardianSplit.lastName,
      guardianFirstName: stu.guardianFirstName || guardianSplit.firstName
    };

    const issues = [];
    if (!record.studentId) issues.push('ខ្វះអត្តលេខ*');
    if (!record.lastName) issues.push('ខ្វះនាមត្រកូល*');
    if (!record.firstName) issues.push('ខ្វះនាមខ្លួន*');
    if (!record.gender) issues.push('ខ្វះភេទ*');
    if (!record.grade) issues.push('ខ្វះថ្នាក់ទី*');
    if (!record.room) issues.push('ខ្វះថ្នាក់*');
    if (record.room && this.slpTemplateValidRooms && !this.slpTemplateValidRooms.has(record.room.toUpperCase())) {
      issues.push(`ថ្នាក់ "${record.room}" មិនមានក្នុងបញ្ជីជម្រើស`);
    }

    return { record, issues };
  };

  AppProto.renderSlpFillPreview = function () {
    const tbody = document.getElementById('slpFillPreviewBody');
    const summaryEl = document.getElementById('slpFillSummaryBadge');
    const alertEl = document.getElementById('slpValidationAlert');
    const btnExport = document.getElementById('btnSlpFillAndExport');
    if (!tbody) return;

    const students = this.getSlpTargetStudents();
    const keepExamples = document.getElementById('slpKeepExampleRows')?.checked ?? true;
    const startRow = keepExamples ? 4 : 2;

    if (students.length === 0) {
      tbody.innerHTML = `<tr><td colspan="13" style="text-align: center; padding: 1.5rem; color: #64748b;">មិនមានទិន្នន័យសិស្សក្នុងវិសាលភាពដែលបានជ្រើសរើសឡើយ</td></tr>`;
      if (summaryEl) summaryEl.textContent = '(0 នាក់)';
      if (alertEl) alertEl.innerHTML = '';
      if (btnExport) btnExport.disabled = true;
      return;
    }

    if (btnExport) btnExport.disabled = false;
    let femaleCount = 0;
    let warningCount = 0;

    const rowsHtml = students.map((stu, idx) => {
      const { record, issues } = this.mapStudentToSlpRecord(stu);
      if (record.gender === 'ស្រី') femaleCount++;
      if (issues.length > 0) warningCount++;

      const parentSummary = [record.fatherName, record.motherName].filter(Boolean).join(' / ') || '-';
      const statusBadge = issues.length === 0
        ? `<span style="background: #dcfce7; color: #166534; padding: 2px 7px; border-radius: 4px; font-weight: 700; font-size: 0.74rem;">✓ គ្រប់លក្ខខណ្ឌ</span>`
        : `<span style="background: #fef3c7; color: #92400e; padding: 2px 7px; border-radius: 4px; font-weight: 700; font-size: 0.74rem;" title="${this.escapeHtml(issues.join(', '))}">⚠ ${this.escapeHtml(issues[0])}</span>`;

      return `
        <tr>
          <td style="text-align: center; font-weight: 600; color: #64748b;">${startRow + idx}</td>
          <td><strong style="color: #0369a1;">${this.escapeHtml(record.studentId || '-')}</strong></td>
          <td>${this.escapeHtml(record.lastName || '-')}</td>
          <td><strong>${this.escapeHtml(record.firstName || '-')}</strong></td>
          <td style="font-family: 'Outfit', sans-serif; font-size: 0.78rem;">${this.escapeHtml(record.latinName || '-')}</td>
          <td style="text-align: center;">${this.escapeHtml(record.gender || '-')}</td>
          <td>${this.escapeHtml(record.dob || '-')}</td>
          <td>${this.escapeHtml(record.grade || '-')}</td>
          <td style="text-align: center;"><span class="badge-room-tag">${this.escapeHtml(record.room || '-')}</span></td>
          <td>${this.escapeHtml(record.stream || '-')}</td>
          <td style="font-size: 0.76rem;">${this.escapeHtml(record.studentStatus || '-')}</td>
          <td style="font-size: 0.76rem;">${this.escapeHtml(parentSummary)}</td>
          <td style="text-align: center;">${statusBadge}</td>
        </tr>
      `;
    }).join('');

    tbody.innerHTML = rowsHtml;

    if (summaryEl) {
      summaryEl.textContent = `(${students.length} នាក់ · ស្រី ${femaleCount} | ប្រុស ${students.length - femaleCount} · សរសេរពីជួរទី ${startRow})`;
    }
    if (alertEl) {
      alertEl.innerHTML = warningCount > 0
        ? `<span style="background: #fef3c7; color: #92400e; padding: 3px 8px; border-radius: 6px; font-weight: 600;"><i class="ri-alert-line"></i> មាន ${warningCount} នាក់ខ្វះព័ត៌មានចាំបាច់ (*) ឬថ្នាក់ខុសពីបញ្ជី</span>`
        : `<span style="background: #dcfce7; color: #166534; padding: 3px 8px; border-radius: 6px; font-weight: 600;"><i class="ri-checkbox-circle-line"></i> ទិន្នន័យគ្រប់លក្ខខណ្ឌ SLP 100%</span>`;
    }
  };

  // Build standard 3-sheet SLP workbook if user did not upload a custom .xlsx template
  AppProto.buildStandardSlpWorkbook = function () {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'SMS-V.01';
    wb.created = new Date();

    // Sheet 1: ទិន្នន័យ
    const wsData = wb.addWorksheet('ទិន្នន័យ');
    const headerRow = wsData.getRow(1);
    SLP_COLUMNS.forEach((colDef) => {
      const cell = headerRow.getCell(colDef.col);
      cell.value = colDef.header;
      cell.font = { name: 'Khmer OS Siemreap', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colDef.required ? 'FF0369A1' : 'FF1E293B' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      wsData.getColumn(colDef.col).width = colDef.width || 18;
      if (colDef.isText) {
        wsData.getColumn(colDef.col).numFmt = '@';
      }
    });
    headerRow.height = 30;
    wsData.views = [{ state: 'frozen', ySplit: 1 }];

    // Example Rows 2 & 3
    [SLP_EXAMPLE_ROW_1, SLP_EXAMPLE_ROW_2].forEach((exRow, idx) => {
      const row = wsData.getRow(2 + idx);
      exRow.forEach((val, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = val;
        if (SLP_COLUMNS[cIdx]?.isText) cell.numFmt = '@';
        cell.font = { name: 'Khmer OS Siemreap', size: 10, italic: true, color: { argb: 'FF64748B' } };
      });
    });

    // Sheet 2: សេចក្តីណែនាំ
    const wsGuide = wb.addWorksheet('សេចក្តីណែនាំ');
    SLP_INSTRUCTIONS_ROWS.forEach((rVals, rIdx) => {
      const row = wsGuide.getRow(rIdx + 1);
      rVals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.font = {
          name: 'Khmer OS Siemreap',
          size: rIdx === 0 ? 13 : 10,
          bold: rIdx === 0 || rIdx === 7
        };
      });
    });
    wsGuide.getColumn(1).width = 48;
    wsGuide.getColumn(2).width = 14;
    wsGuide.getColumn(3).width = 62;
    wsGuide.getColumn(4).width = 24;

    // Sheet 3: បញ្ជីជម្រើស
    const wsOpts = wb.addWorksheet('បញ្ជីជម្រើស');
    SLP_OPTION_COLUMNS.forEach((optCol, idx) => {
      const colNum = idx + 1;
      const hdr = wsOpts.getRow(1).getCell(colNum);
      hdr.value = optCol.header;
      hdr.font = { name: 'Khmer OS Siemreap', size: 10, bold: true };
      wsOpts.getColumn(colNum).width = 24;
      optCol.values.forEach((val, vIdx) => {
        const c = wsOpts.getRow(2 + vIdx).getCell(colNum);
        c.value = val;
        c.font = { name: 'Khmer OS Siemreap', size: 10 };
      });
    });

    return wb;
  };

  AppProto.downloadExcelJsWorkbook = async function (wb, filename) {
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 250);
  };

  AppProto.exportBlankSlpStandardTemplate = async function () {
    if (typeof ExcelJS === 'undefined') {
      this.showToast('បណ្ណាល័យ ExcelJS មិនទាន់ដំណើរការឡើយ!', 'error');
      return;
    }
    try {
      const wb = this.buildStandardSlpWorkbook();
      await this.downloadExcelJsWorkbook(wb, 'ទម្រង់គំរូ_SLP_95_Columns_Template.xlsx');
      this.showToast('បានទាញយកទម្រង់គំរូ SLP ទទេ រួចរាល់!', 'success');
    } catch (err) {
      this.showToast(`មិនអាចបង្កើតឯកសារ SLP បានទេ៖ ${err.message}`, 'error');
    }
  };

  AppProto.executeSlpFillAndExport = async function () {
    if (typeof ExcelJS === 'undefined') {
      this.showToast('បណ្ណាល័យ ExcelJS មិនទាន់ដំណើរការឡើយ!', 'error');
      return;
    }

    const students = this.getSlpTargetStudents();
    if (!students || students.length === 0) {
      this.showToast('មិនមានទិន្នន័យសិស្សសម្រាប់បំពេញចូលទម្រង់ SLP ឡើយ!', 'error');
      return;
    }

    const keepExamples = document.getElementById('slpKeepExampleRows')?.checked ?? true;
    const clearExisting = document.getElementById('slpClearExistingRows')?.checked ?? true;
    const startRow = keepExamples ? 4 : 2;

    try {
      let wb;
      let colMap = {};

      if (this.slpTemplateBuffer) {
        wb = new ExcelJS.Workbook();
        await wb.xlsx.load(this.slpTemplateBuffer.slice(0));
        colMap = this.slpTemplateHeaderColMap || {};
      } else {
        wb = this.buildStandardSlpWorkbook();
      }

      const wsData = wb.getWorksheet('ទិន្នន័យ') || wb.worksheets[0];
      if (!wsData) {
        throw new Error('រកមិនឃើញសន្លឹក "ទិន្នន័យ" ឡើយ!');
      }

      // Clear any pre-existing data rows >= startRow if requested
      if (clearExisting && wsData.rowCount >= startRow) {
        const maxClearCols = Math.max(wsData.columnCount || 0, SLP_COLUMNS.length);
        for (let r = startRow; r <= wsData.rowCount; r++) {
          const row = wsData.getRow(r);
          for (let c = 1; c <= maxClearCols; c++) {
            const cell = row.getCell(c);
            if (cell.value !== null && cell.value !== undefined) {
              cell.value = null;
            }
          }
        }
      }

      // Write student rows starting at startRow
      students.forEach((stu, idx) => {
        const { record } = this.mapStudentToSlpRecord(stu);
        const excelRow = wsData.getRow(startRow + idx);

        SLP_COLUMNS.forEach(def => {
          const targetCol = colMap[def.key] || def.col;
          const cell = excelRow.getCell(targetCol);
          const val = record[def.key];

          if (val === '' || val === null || val === undefined) {
            cell.value = null;
          } else if (def.isInt && typeof val === 'number') {
            cell.value = val;
          } else {
            cell.value = String(val);
            if (def.isText) {
              cell.numFmt = '@';
            }
          }
        });
      });

      const dateStr = new Date().toISOString().slice(0, 10);
      const scope = document.getElementById('slpExportScope')?.value || 'current';
      const scopeTag = scope === 'all'
        ? 'All_Students'
        : String(this.sectionFilter && this.sectionFilter !== 'ALL' ? this.sectionFilter : (this.activeClass || 'Class')).replace(/[\\/:*?"<>|]/g, '_');

      const baseName = this.slpTemplateFileName
        ? this.slpTemplateFileName.replace(/\.xlsx$/i, '')
        : 'SLP_Student_Import';
      const outputName = `${baseName}_Filled_${scopeTag}_${dateStr}.xlsx`;

      await this.downloadExcelJsWorkbook(wb, outputName);
      this.showToast(`បានបំពេញទិន្នន័យសិស្ស ${students.length} នាក់ និងនាំចេញ "${outputName}" ជោគជ័យ!`, 'success');
    } catch (err) {
      console.error('SLP Fill & Export failed:', err);
      this.showToast(`មានបញ្ហាក្នុងការបំពេញ និងនាំចេញ SLP៖ ${err.message}`, 'error');
    }
  };

  // --------------------------------------------------------------------------
  // Tab 2 & Auto-Detection: Import Filled SLP Excel -> SMS
  // --------------------------------------------------------------------------

  AppProto.isSlpFormat = function (rawRows) {
    if (!rawRows || rawRows.length === 0) return false;
    const firstRowStr = (rawRows[0] || []).map(c => String(c || '').toLowerCase()).join(' ');
    return (
      firstRowStr.includes('អត្តលេខសិស្ស') &&
      firstRowStr.includes('នាមត្រកូល') &&
      firstRowStr.includes('នាមខ្លួន') &&
      (firstRowStr.includes('student id') || firstRowStr.includes('គន្លងសិក្សា') || firstRowStr.includes('ស្ថានភាពសិស្ស'))
    );
  };

  AppProto.parseSlpRawRowsToStudents = function (rawRows) {
    if (!rawRows || rawRows.length < 2) return [];
    const headerCells = (rawRows[0] || []).map(c => String(c || '').trim());
    const colMap = buildSlpHeaderColMap(headerCells, false);

    const parsed = [];
    let autoCounter = (this.students ? this.students.length : 0) + 1;

    for (let r = 1; r < rawRows.length; r++) {
      const row = rawRows[r];
      if (!row || row.every(c => !String(c ?? '').trim())) continue;

      const getVal = (key) => {
        const idx = colMap[key];
        if (idx === undefined || idx < 0 || idx >= row.length) return '';
        const v = row[idx];
        if (v === null || v === undefined) return '';
        if (v instanceof Date) {
          const dd = String(v.getUTCDate()).padStart(2, '0');
          const mm = String(v.getUTCMonth() + 1).padStart(2, '0');
          const yyyy = v.getUTCFullYear();
          return `${dd}/${mm}/${yyyy}`;
        }
        return String(v).trim();
      };

      const rawId = getVal('studentId');
      // Skip example rows 2-3 ("ឧទាហរណ៍ ១", "ឧទាហរណ៍ ២")
      if (rawId.startsWith('ឧទាហរណ៍')) continue;

      let lastName = getVal('lastName');
      let firstName = getVal('firstName');
      const khmerName = typeof this.cleanStudentName === 'function'
        ? this.cleanStudentName(`${lastName} ${firstName}`.trim())
        : `${lastName} ${firstName}`.trim();

      if (!khmerName && !rawId) continue;

      const id = rawId || `STU-${String(autoCounter++).padStart(3, '0')}`;
      let gender = getVal('gender') || 'ស្រី';
      if (/^(ប|ប្រុស|m|male)$/i.test(gender)) gender = 'ប្រុស';
      else if (/^(ស|ស្រី|f|female)$/i.test(gender)) gender = 'ស្រី';

      const rawDob = getVal('dob');
      const dob = rawDob && typeof this.formatReportDob === 'function' ? this.formatReportDob(rawDob) : rawDob;

      const roomRaw = getVal('room');
      const gradeRaw = getVal('grade');
      let className = '';
      if (roomRaw) {
        const p = parseGradeAndRoom(roomRaw);
        className = p.room || roomRaw.trim().toUpperCase();
      } else if (gradeRaw) {
        const gNum = khmerDigitsToLatin(gradeRaw).replace(/\D+/g, '');
        className = gNum ? `ថ្នាក់ទី${gNum}` : gradeRaw;
      }

      const stream = getVal('stream');
      let classType = 'ទូទៅ';
      if (stream.includes('សង្គម')) classType = 'វិទ្យាសាស្ត្រសង្គម';
      else if (stream.includes('វិទ្យាសាស្ត្រ')) classType = 'វិទ្យាសាស្ត្រ';

      // Address & POB resolution (combine split geo columns if full text is blank)
      const pobParts = [getVal('pobVillage'), getVal('pobCommune'), getVal('pobDistrict'), getVal('pobProvince')].filter(Boolean);
      const pob = getVal('pob') || pobParts.join(', ');
      const addrParts = [getVal('addrVillage'), getVal('addrCommune'), getVal('addrDistrict'), getVal('addrProvince')].filter(Boolean);
      const address = getVal('address') || addrParts.join(', ');

      let pobGeoCodes = { provinceCode: '', districtCode: '', communeCode: '', villageCode: '' };
      let addrGeoCodes = { provinceCode: '', districtCode: '', communeCode: '', villageCode: '' };
      if (window.CambodiaGeoHelper) {
        if (pob) pobGeoCodes = window.CambodiaGeoHelper.parseAddressString(pob) || pobGeoCodes;
        if (address) addrGeoCodes = window.CambodiaGeoHelper.parseAddressString(address) || addrGeoCodes;
      }

      const fatherName = getVal('fatherName') || [getVal('fatherLastName'), getVal('fatherFirstName')].filter(Boolean).join(' ');
      const motherName = getVal('motherName') || [getVal('motherLastName'), getVal('motherFirstName')].filter(Boolean).join(' ');
      const guardianName = getVal('guardianName') || [getVal('guardianLastName'), getVal('guardianFirstName')].filter(Boolean).join(' ');
      const phone = getVal('phone') || getVal('guardianPhone') || getVal('emergencyPhone');

      let age = '';
      if (dob) {
        const ym = dob.match(/\b(19\d\d|20\d\d)\b/);
        if (ym) age = String(new Date().getFullYear() - parseInt(ym[1], 10));
      }

      parsed.push({
        id,
        lastName,
        firstName,
        khmerName: khmerName || id,
        latinName: getVal('latinName'),
        gender,
        dob: dob === '-' ? '' : dob,
        age,
        nationality: getVal('nationality') || 'ខ្មែរ',
        birthCertNo: getVal('birthCertNo'),
        studentPhone: getVal('phone'),
        phone,
        birthPlace: pob,
        pob,
        pobProvinceCode: pobGeoCodes.provinceCode || '',
        pobDistrictCode: pobGeoCodes.districtCode || '',
        pobCommuneCode: pobGeoCodes.communeCode || '',
        pobVillageCode: pobGeoCodes.villageCode || '',
        address,
        provinceCode: addrGeoCodes.provinceCode || '',
        districtCode: addrGeoCodes.districtCode || '',
        communeCode: addrGeoCodes.communeCode || '',
        villageCode: addrGeoCodes.villageCode || '',
        class: className,
        newClass: className,
        classType,
        studentType: mapSlpStudentTypeToSms(getVal('studentType')),
        studentStatus: mapSlpStatusToSms(getVal('studentStatus')),
        dropoutReason: getVal('dropoutReason'),
        destinationSchoolType: getVal('destinationSchoolType'),
        destinationSchool: getVal('destinationSchool'),
        destinationSchoolCode: getVal('destinationSchoolCode'),
        condition: getVal('condition') || 'សិស្សដើមឆ្នាំ',
        primarySchool: getVal('primarySchool'),
        previousSchool: getVal('primarySchool'),
        attendedKindergarten: getVal('attendedKindergarten'),
        previousSchoolingNotes: getVal('previousSchoolingNotes'),
        note: getVal('previousSchoolingNotes'),
        indigenous: getVal('indigenous') || 'មិនមាន',
        disability: getVal('disability') || 'មិនមាន',
        orphan: getVal('orphan') || 'មិនមាន',
        migration: getVal('migration') || 'មិនមាន',
        youthCouncilRole: getVal('youthCouncilRole') || 'សមាជិក',
        pisa: getVal('pisa') || '✖️',
        studyPlan: getVal('studyPlan'),
        scholarship: getVal('scholarship') || 'មិនមាន',
        fatherName,
        fatherLastName: getVal('fatherLastName'),
        fatherFirstName: getVal('fatherFirstName'),
        fatherJob: getVal('fatherJob'),
        fatherPhone: getVal('fatherPhone'),
        fatherAddress: getVal('fatherAddress') || [getVal('fatherAddrVillage'), getVal('fatherAddrCommune'), getVal('fatherAddrDistrict'), getVal('fatherAddrProvince')].filter(Boolean).join(', '),
        motherName,
        motherLastName: getVal('motherLastName'),
        motherFirstName: getVal('motherFirstName'),
        motherJob: getVal('motherJob'),
        motherPhone: getVal('motherPhone'),
        motherAddress: getVal('motherAddress') || [getVal('motherAddrVillage'), getVal('motherAddrCommune'), getVal('motherAddrDistrict'), getVal('motherAddrProvince')].filter(Boolean).join(', '),
        parentsPob: getVal('parentsPob') || [getVal('parentsPobVillage'), getVal('parentsPobCommune'), getVal('parentsPobDistrict'), getVal('parentsPobProvince')].filter(Boolean).join(', '),
        guardianOtherThanParents: getVal('guardianOtherThanParents'),
        guardianType: getVal('guardianType'),
        guardian: guardianName || fatherName || motherName,
        guardianGender: getVal('guardianGender'),
        guardianLastName: getVal('guardianLastName'),
        guardianFirstName: getVal('guardianFirstName'),
        guardianJob: getVal('guardianJob'),
        guardianPhone: getVal('guardianPhone'),
        guardianAddress: getVal('guardianAddress') || [getVal('guardianAddrVillage'), getVal('guardianAddrCommune'), getVal('guardianAddrDistrict'), getVal('guardianAddrProvince')].filter(Boolean).join(', '),
        emergencyContact: getVal('emergencyContact'),
        emergencyPhone: getVal('emergencyPhone'),
        emergencyRelationship: getVal('emergencyRelationship'),
        guardianPob: getVal('guardianPob') || [getVal('guardianPobVillage'), getVal('guardianPobCommune'), getVal('guardianPobDistrict'), getVal('guardianPobProvince')].filter(Boolean).join(', '),
        parentParticipation: getVal('parentParticipation'),
        siblings: getVal('siblings'),
        idPoor: getVal('idPoor') || 'មិនមាន',
        familyIncome: getVal('familyIncome'),
        livingCondition: getVal('livingCondition') || 'រស់នៅជាមួយឪពុកម្តាយ',
        domesticViolence: getVal('domesticViolence') || 'មិនមាន',
        familyShelter: getVal('familyShelter') || 'ផ្ទះផ្ទាល់ខ្លួន',
        healthIssues: getVal('healthIssues') || 'សុខភាពល្អ',
        healthProvider: getVal('healthProvider') || 'មិនមាន'
      });
    }

    return parsed;
  };

  function normalizeSlpStrictName(raw) {
    return String(raw || '')
      .replace(/[\u200b-\u200d\ufeff]/g, '')
      .replace(/\./g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeSlpStrictGender(raw) {
    const g = String(raw || '').trim();
    if (/^(ប|ប្រុស|m|male)$/i.test(g)) return 'ប្រុស';
    if (/^(ស|ស្រី|f|female)$/i.test(g)) return 'ស្រី';
    return g;
  }

  function normalizeSlpStrictRoom(raw) {
    const r = String(raw || '').trim();
    if (!r) return '';
    const parsed = parseGradeAndRoom(r);
    return (parsed.room || r).trim().toUpperCase();
  }

  function remapObjectKeysTwoPhase(obj, idMap) {
    if (!obj || typeof obj !== 'object' || !idMap) return 0;
    const staged = {};
    let moved = 0;
    Object.keys(obj).forEach(oldKey => {
      if (Object.prototype.hasOwnProperty.call(idMap, oldKey)) {
        staged[idMap[oldKey]] = obj[oldKey];
        delete obj[oldKey];
        moved++;
      }
    });
    Object.keys(staged).forEach(newKey => {
      obj[newKey] = staged[newKey];
    });
    return moved;
  }

  AppProto.analyzeSlpIdUpdates = function (importedStudents) {
    const students = this.students || [];
    const byKey = new Map();
    const byKeyNoSpace = new Map();
    const byId = new Map();

    students.forEach((s, idx) => {
      if (!s || s.isDeleted) return;
      const curId = String(s.id || '').trim();
      if (curId) byId.set(curId, { idx, stu: s });

      const nm = normalizeSlpStrictName(s.khmerName || `${s.lastName || ''} ${s.firstName || ''}`);
      const g = normalizeSlpStrictGender(s.gender);
      const rm = normalizeSlpStrictRoom(s.class || s.newClass);
      if (!nm || !rm) return;

      const k = `${nm}|${g}|${rm}`;
      const kNs = `${nm.replace(/\s+/g, '')}|${g}|${rm}`;
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push({ idx, stu: s });
      if (!byKeyNoSpace.has(kNs)) byKeyNoSpace.set(kNs, []);
      byKeyNoSpace.get(kNs).push({ idx, stu: s });
    });

    const targetIdCounts = new Map();
    (importedStudents || []).forEach(imp => {
      const tid = String(imp.id || '').trim();
      if (tid) targetIdCounts.set(tid, (targetIdCounts.get(tid) || 0) + 1);
    });

    const prelimRows = [];
    const candidateOldIds = new Set();
    const candidateIdxSeen = new Set();

    (importedStudents || []).forEach(imp => {
      const newId = String(imp.id || '').trim();
      const nm = normalizeSlpStrictName(imp.khmerName || `${imp.lastName || ''} ${imp.firstName || ''}`);
      const g = normalizeSlpStrictGender(imp.gender);
      const rm = normalizeSlpStrictRoom(imp.class || imp.newClass);

      if (!newId || !nm || !rm) {
        prelimRows.push({ imp, existing: null, existingIdx: -1, oldId: '', newId, status: 'not_found' });
        return;
      }

      const k = `${nm}|${g}|${rm}`;
      const kNs = `${nm.replace(/\s+/g, '')}|${g}|${rm}`;
      const matches = byKey.get(k) || byKeyNoSpace.get(kNs) || [];

      if (matches.length === 0) {
        prelimRows.push({ imp, existing: null, existingIdx: -1, oldId: '', newId, status: 'not_found' });
      } else if (matches.length > 1) {
        prelimRows.push({ imp, existing: null, existingIdx: -1, oldId: '', newId, status: 'ambiguous' });
      } else {
        const { idx, stu } = matches[0];
        const oldId = String(stu.id || '').trim();
        if ((targetIdCounts.get(newId) || 0) > 1 || candidateIdxSeen.has(idx)) {
          prelimRows.push({ imp, existing: stu, existingIdx: idx, oldId, newId, status: 'collision' });
        } else if (oldId === newId) {
          prelimRows.push({ imp, existing: stu, existingIdx: idx, oldId, newId, status: 'same' });
        } else {
          candidateIdxSeen.add(idx);
          if (oldId) candidateOldIds.add(oldId);
          prelimRows.push({ imp, existing: stu, existingIdx: idx, oldId, newId, status: 'change' });
        }
      }
    });

    const idMap = {};
    const studentIdxMap = new Map();
    const counts = { change: 0, same: 0, notFound: 0, ambiguous: 0, collision: 0 };

    // Resolve collisions: target ID belongs to another student NOT vacating its oldId in this batch
    const rows = prelimRows.map(row => {
      if (row.status === 'change') {
        const holder = byId.get(row.newId);
        if (holder && holder.idx !== row.existingIdx && !candidateOldIds.has(row.newId)) {
          counts.collision++;
          return { ...row, status: 'collision' };
        }
        if (row.oldId) idMap[row.oldId] = row.newId;
        studentIdxMap.set(row.existingIdx, row.newId);
        counts.change++;
        return row;
      }
      if (row.status === 'same') counts.same++;
      else if (row.status === 'not_found') counts.notFound++;
      else if (row.status === 'ambiguous') counts.ambiguous++;
      else if (row.status === 'collision') counts.collision++;
      return row;
    });

    return { rows, idMap, studentIdxMap, counts };
  };

  AppProto.renderSlpImportPreview = function () {
    const students = this.slpParsedImportStudents || [];
    const previewContainer = document.getElementById('slpImportPreviewContainer');
    const previewBody = document.getElementById('slpImportPreviewBody');
    const countBadge = document.getElementById('slpImportCountBadge');
    const btnConfirm = document.getElementById('btnConfirmSlpImportToSms');
    if (!previewBody) return;

    const mode = document.querySelector('input[name="slpImportModeRadio"]:checked')?.value || 'update';

    if (mode === 'update_id') {
      const analysis = this.analyzeSlpIdUpdates(students);
      previewBody.innerHTML = analysis.rows.map((item, idx) => {
        const stu = item.imp;
        let idCell = `<strong style="color: #0369a1;">${this.escapeHtml(item.newId)}</strong>`;
        let badge = '';
        if (item.status === 'change') {
          idCell = `<span style="color:#64748b;text-decoration:line-through;">${this.escapeHtml(item.oldId)}</span> <span style="color:#b45309;font-weight:700;">→ ${this.escapeHtml(item.newId)}</span>`;
          badge = `<span style="background:#fef3c7;color:#b45309;padding:2px 7px;border-radius:4px;font-weight:700;font-size:0.74rem;">ប្តូរ ID</span>`;
        } else if (item.status === 'same') {
          badge = `<span style="background:#dcfce7;color:#166534;padding:2px 7px;border-radius:4px;font-weight:700;font-size:0.74rem;">ដូចគ្នាស្រាប់</span>`;
        } else if (item.status === 'not_found') {
          badge = `<span style="background:#f1f5f9;color:#475569;padding:2px 7px;border-radius:4px;font-weight:700;font-size:0.74rem;">រកមិនឃើញ</span>`;
        } else if (item.status === 'ambiguous') {
          badge = `<span style="background:#fee2e2;color:#b91c1c;padding:2px 7px;border-radius:4px;font-weight:700;font-size:0.74rem;">ស្ទួនឈ្មោះ</span>`;
        } else {
          idCell = `<span style="color:#64748b;">${this.escapeHtml(item.oldId)}</span> → <strong style="color:#dc2626;">${this.escapeHtml(item.newId)}</strong>`;
          badge = `<span style="background:#fee2e2;color:#dc2626;padding:2px 7px;border-radius:4px;font-weight:700;font-size:0.74rem;">ជាន់ ID</span>`;
        }

        return `
          <tr>
            <td style="text-align: center;">${idx + 1}</td>
            <td>${idCell}</td>
            <td><strong>${this.escapeHtml(stu.khmerName)}</strong></td>
            <td style="font-family: 'Outfit', sans-serif; font-size: 0.78rem;">${this.escapeHtml(stu.latinName || '-')}</td>
            <td style="text-align: center;">${this.escapeHtml(stu.gender)}</td>
            <td>${this.escapeHtml(stu.dob || '-')}</td>
            <td style="text-align: center;"><span class="badge-room-tag">${this.escapeHtml(stu.class || '-')}</span></td>
            <td>${this.escapeHtml(stu.classType || 'ទូទៅ')}</td>
            <td style="text-align: center;">${badge}</td>
          </tr>
        `;
      }).join('');

      if (countBadge) {
        const c = analysis.counts;
        countBadge.textContent = `${students.length} នាក់ (ប្តូរ ID: ${c.change} | ដូចគ្នា: ${c.same} | រកមិនឃើញ: ${c.notFound} | ជាន់/ស្ទួន: ${c.collision + c.ambiguous})`;
      }
      if (previewContainer) previewContainer.style.display = students.length ? 'block' : 'none';
      if (btnConfirm) btnConfirm.disabled = analysis.counts.change === 0;
      return;
    }

    let matchCount = 0;
    previewBody.innerHTML = students.map((stu, idx) => {
      const existing = mode === 'update' && typeof this.findExistingStudent === 'function' ? this.findExistingStudent(stu) : null;
      if (existing) matchCount++;
      const badge = existing
        ? `<span style="background: #e0f2fe; color: #0284c7; padding: 2px 7px; border-radius: 4px; font-weight: 700; font-size: 0.74rem;">Update</span>`
        : `<span style="background: #dcfce7; color: #166534; padding: 2px 7px; border-radius: 4px; font-weight: 700; font-size: 0.74rem;">ថ្មី</span>`;

      return `
        <tr>
          <td style="text-align: center;">${idx + 1}</td>
          <td><strong style="color: #0369a1;">${this.escapeHtml(stu.id)}</strong></td>
          <td><strong>${this.escapeHtml(stu.khmerName)}</strong></td>
          <td style="font-family: 'Outfit', sans-serif; font-size: 0.78rem;">${this.escapeHtml(stu.latinName || '-')}</td>
          <td style="text-align: center;">${this.escapeHtml(stu.gender)}</td>
          <td>${this.escapeHtml(stu.dob || '-')}</td>
          <td style="text-align: center;"><span class="badge-room-tag">${this.escapeHtml(stu.class || '-')}</span></td>
          <td>${this.escapeHtml(stu.classType || 'ទូទៅ')}</td>
          <td style="text-align: center;">${badge}</td>
        </tr>
      `;
    }).join('');

    if (countBadge) {
      countBadge.textContent = `${students.length} នាក់ (Update: ${matchCount} | ថ្មី: ${students.length - matchCount})`;
    }
    if (previewContainer) previewContainer.style.display = students.length ? 'block' : 'none';
    if (btnConfirm) btnConfirm.disabled = students.length === 0;
  };

  AppProto.handleSlpFilledImportFile = async function (file) {
    if (!file) return;
    const statusEl = document.getElementById('slpImportStatus');
    const previewContainer = document.getElementById('slpImportPreviewContainer');
    const btnConfirm = document.getElementById('btnConfirmSlpImportToSms');

    try {
      let rawRows = [];
      if (typeof ExcelJS !== 'undefined' && /\.xlsx$/i.test(file.name)) {
        const buf = await file.arrayBuffer();
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(buf);
        const ws = wb.getWorksheet('ទិន្នន័យ') || wb.worksheets[0];
        if (!ws) throw new Error('រកមិនឃើញសន្លឹកទិន្នន័យឡើយ!');
        const maxCols = Math.max(ws.columnCount || 0, SLP_COLUMNS.length);
        for (let r = 1; r <= ws.rowCount; r++) {
          const row = ws.getRow(r);
          const arr = [];
          for (let c = 1; c <= maxCols; c++) {
            arr.push(getExcelJsCellText(row.getCell(c)));
          }
          rawRows.push(arr);
        }
      } else if (typeof XLSX !== 'undefined') {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
        const sheetName = wb.SheetNames.includes('ទិន្នន័យ') ? 'ទិន្នន័យ' : wb.SheetNames[0];
        rawRows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '' });
      } else {
        throw new Error('មិនអាចផ្ទុកកម្មវិធីអានឯកសារ Excel បានទេ!');
      }

      if (!this.isSlpFormat(rawRows)) {
        throw new Error('ឯកសារនេះមិនមែនជាទម្រង់ SLP (៩៥ ជួរឈរ) ឡើយ!');
      }

      const students = this.parseSlpRawRowsToStudents(rawRows);
      if (students.length === 0) {
        throw new Error('រកមិនឃើញទិន្នន័យសិស្សក្នុងឯកសារ SLP ឡើយ!');
      }

      this.slpParsedImportStudents = students;
      this.renderSlpImportPreview();
      if (statusEl) {
        statusEl.innerHTML = `<span style="color: #15803d; font-weight: 600;"><i class="ri-checkbox-circle-fill"></i> បានវិភាគឯកសារ "${this.escapeHtml(file.name)}" ជោគជ័យ៖ រកឃើញសិស្ស ${students.length} នាក់។</span>`;
      }
    } catch (err) {
      this.slpParsedImportStudents = [];
      if (previewContainer) previewContainer.style.display = 'none';
      if (btnConfirm) btnConfirm.disabled = true;
      if (statusEl) {
        statusEl.innerHTML = `<span style="color: #dc2626;"><i class="ri-error-warning-fill"></i> ${this.escapeHtml(err.message)}</span>`;
      }
      this.showToast(err.message || 'មានបញ្ហាក្នុងការអានឯកសារ SLP!', 'error');
    }
  };

  AppProto.applySlpIdUpdates = function (importedStudents) {
    const analysis = this.analyzeSlpIdUpdates(importedStudents);
    const { idMap, studentIdxMap, counts } = analysis;
    if (counts.change === 0) {
      return { updated: 0, same: counts.same, skipped: counts.notFound + counts.ambiguous + counts.collision };
    }

    if (typeof this.createAutoBackup === 'function') {
      this.createAutoBackup(`មុនពេលប្តូរអត្តលេខ (Update ID) ពី SLP (${counts.change} នាក់)`);
    }

    // 1. Update student objects
    studentIdxMap.forEach((newId, idx) => {
      const stu = this.students[idx];
      if (!stu) return;
      stu.id = newId;
      if (!newId.startsWith('STU-')) {
        stu.geipId = newId;
      }
    });

    // 2. Scores (two-phase)
    if (this.scores && typeof this.scores === 'object') {
      remapObjectKeysTwoPhase(this.scores, idMap);
    }

    // 3. Book lending (two-phase)
    if (this.bookLending && typeof this.bookLending === 'object') {
      remapObjectKeysTwoPhase(this.bookLending, idMap);
    }

    // 4. Exam arrangements (legacy & per-period)
    const arrLists = [this.examArrangements, ...Object.values(this.examArrangementsByPeriod || {})];
    arrLists.forEach(arr => {
      if (!Array.isArray(arr)) return;
      arr.forEach(item => {
        if (item && typeof item === 'object') {
          const oldSid = String(item.studentId || '').trim();
          if (Object.prototype.hasOwnProperty.call(idMap, oldSid)) {
            item.studentId = idMap[oldSid];
          }
        }
      });
    });

    // 5. Homeroom committees
    if (this.homeroomCommittees && typeof this.homeroomCommittees === 'object') {
      Object.values(this.homeroomCommittees).forEach(rec => {
        if (!rec || typeof rec !== 'object') return;
        ['presidentId', 'vicePresident1Id', 'vicePresident2Id'].forEach(fld => {
          const v = String(rec[fld] || '').trim();
          if (Object.prototype.hasOwnProperty.call(idMap, v)) rec[fld] = idMap[v];
        });
        if (Array.isArray(rec.subBranches)) {
          rec.subBranches.forEach(sb => {
            if (!sb || typeof sb !== 'object') return;
            ['leaderId', 'deputyId'].forEach(fld => {
              const v = String(sb[fld] || '').trim();
              if (Object.prototype.hasOwnProperty.call(idMap, v)) sb[fld] = idMap[v];
            });
            if (Array.isArray(sb.members)) {
              sb.members.forEach(mem => {
                if (mem && typeof mem === 'object') {
                  const v = String(mem.studentId || '').trim();
                  if (Object.prototype.hasOwnProperty.call(idMap, v)) mem.studentId = idMap[v];
                }
              });
            }
          });
        }
      });
    }

    // 6. Student attendance
    if (this.studentAttendance && typeof this.studentAttendance === 'object') {
      Object.values(this.studentAttendance).forEach(rec => {
        if (rec && typeof rec === 'object' && rec.records && typeof rec.records === 'object') {
          remapObjectKeysTwoPhase(rec.records, idMap);
        }
      });
    }

    // 7. Student study plans
    if (this.studentStudyPlans && typeof this.studentStudyPlans === 'object') {
      Object.values(this.studentStudyPlans).forEach(plan => {
        if (!plan || typeof plan !== 'object') return;
        const sel = String(plan.selectedStudentId || '').trim();
        if (Object.prototype.hasOwnProperty.call(idMap, sel)) {
          plan.selectedStudentId = idMap[sel];
        }
        if (plan.students && typeof plan.students === 'object') {
          const movedNewIds = new Set();
          const staged = {};
          Object.keys(plan.students).forEach(oldK => {
            if (Object.prototype.hasOwnProperty.call(idMap, oldK)) {
              const newK = idMap[oldK];
              const entry = plan.students[oldK];
              if (entry && typeof entry === 'object') entry.studentId = newK;
              staged[newK] = entry;
              delete plan.students[oldK];
              movedNewIds.add(newK);
            }
          });
          Object.keys(staged).forEach(newK => {
            plan.students[newK] = staged[newK];
          });
          Object.keys(plan.students).forEach(k => {
            if (movedNewIds.has(k)) return;
            const entry = plan.students[k];
            if (entry && typeof entry === 'object') {
              const innerId = String(entry.studentId || '').trim();
              if (Object.prototype.hasOwnProperty.call(idMap, innerId)) {
                entry.studentId = idMap[innerId];
              }
            }
          });
        }
      });
    }

    // 8. Restored student log (lowercase keys)
    if (this.restoredStudentLog && typeof this.restoredStudentLog === 'object') {
      const lowerMap = {};
      Object.keys(idMap).forEach(k => {
        lowerMap[k.toLowerCase()] = idMap[k].toLowerCase();
      });
      remapObjectKeysTwoPhase(this.restoredStudentLog, lowerMap);
    }

    this._restoreEpoch = `restore_slp_id_${Date.now()}`;
    this.saveState(true);
    if (typeof this.syncToSQLite === 'function') this.syncToSQLite();
    if (typeof this.populateClassSectionToolbarFilter === 'function') this.populateClassSectionToolbarFilter();
    this.renderNavigation();
    this.renderCurrentView();

    if (typeof this.pushToSupabase === 'function' && typeof this.getSupabaseConfig === 'function' && this.getSupabaseConfig()?.url) {
      this.pushToSupabase({
        silent: true,
        pruneStaleCloud: true,
        bumpEpoch: this._restoreEpoch,
        forceFullScores: true
      }).catch(err => console.warn('Supabase push after SLP ID update warning:', err));
    }

    return {
      updated: counts.change,
      same: counts.same,
      skipped: counts.notFound + counts.ambiguous + counts.collision
    };
  };

  AppProto.applySlpImportedStudents = function (students, mode = 'update') {
    if (!students || students.length === 0) return { added: 0, updated: 0 };
    let added = 0;
    let updated = 0;

    students.forEach(newStu => {
      const existingIdx = mode === 'update' && typeof this.findExistingStudentIndex === 'function'
        ? this.findExistingStudentIndex(newStu)
        : -1;

      if (existingIdx !== -1) {
        const current = this.students[existingIdx];
        this.students[existingIdx] = {
          ...current,
          ...newStu,
          id: current.id,
          class: newStu.class || current.class,
          newClass: newStu.class || current.newClass || current.class,
          oldClass: current.oldClass || ''
        };
        updated++;
      } else {
        const finalStu = { ...newStu };
        if (this.students.some(s => s.id === finalStu.id)) {
          finalStu.id = `${finalStu.id}_${Date.now().toString().slice(-4)}`;
        }
        this.students.push(finalStu);
        if (!this.scores[finalStu.id]) this.scores[finalStu.id] = {};
        added++;
      }
    });

    if (typeof this.createAutoBackup === 'function') {
      this.createAutoBackup(`នាំចូលសិស្ស SLP (ថ្មី ${added} | Update ${updated})`);
    }
    this.saveState(true);
    if (typeof this.syncToSQLite === 'function') this.syncToSQLite();
    if (typeof this.populateClassSectionToolbarFilter === 'function') this.populateClassSectionToolbarFilter();
    this.renderNavigation();
    this.renderCurrentView();
    return { added, updated };
  };

  AppProto.confirmSlpImportToSms = function () {
    const students = this.slpParsedImportStudents || [];
    if (students.length === 0) {
      this.showToast('មិនមានទិន្នន័យសិស្ស SLP សម្រាប់នាំចូលឡើយ!', 'error');
      return;
    }
    const mode = document.querySelector('input[name="slpImportModeRadio"]:checked')?.value || 'update';
    if (mode === 'update_id') {
      const res = this.applySlpIdUpdates(students);
      this.closeSlpManagerModal();
      this.showToast(
        `បានប្តូរអត្តលេខ (ID) សិស្សជោគជ័យ ${res.updated} នាក់ (ដូចគ្នាស្រាប់ ${res.same} | រំលង ${res.skipped})!`,
        'success'
      );
      return;
    }
    const { added, updated } = this.applySlpImportedStudents(students, mode);
    this.closeSlpManagerModal();
    this.showToast(`បាននាំចូលទិន្នន័យសិស្សពី SLP ជោគជ័យ! បន្ថែមថ្មី ${added} នាក់ និងធ្វើបច្ចុប្បន្នភាព ${updated} នាក់។`, 'success');
  };

  // Also allow standard Student Import modal to process SLP files smoothly
  AppProto.processSlpImportRows = function (rawRows) {
    const students = this.parseSlpRawRowsToStudents(rawRows);
    if (students.length === 0) {
      this.showToast('មិនអាចស្រង់ទិន្នន័យសិស្សពីឯកសារ SLP បានឡើយ!', 'error');
      return;
    }
    this.parsedImportStudents = students;
    if (typeof this.renderImportPreview === 'function') {
      this.renderImportPreview(students);
    }
  };
})(ScoreManagementApp.prototype);
