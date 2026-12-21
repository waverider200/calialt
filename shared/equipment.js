// Brands and models offered when someone adds a machine or starts a repair.
// To add a brand or model, add it here. "Other / not listed" is added automatically by the picker,
// so customers can always type their own. Models are grouped by series (shown as headings in the list).
const s = (series, models) => [series, models]
const brand = (name, group, series) => ({ brand: name, group, series: Object.fromEntries(series) })

export const GROUPS = ['Popular tractor and combine brands', 'More tractor and combine brands', 'Farm trucks and semis', 'Skid steers, sprayers and other']

export const EQUIPMENT = [
  brand('John Deere', GROUPS[0], [
    s('Compact tractors', ['1023E', '1025R', '2025R', '3025E', '3032E', '3038E', '3039R', '3046R', '4044M', '4052M', '4066M', '4066R']),
    s('5E series', ['5045E', '5050E', '5055E', '5060E', '5065E', '5067E', '5075E']),
    s('5M series', ['5075M', '5085M', '5095M', '5105M', '5115M', '5120M', '5130M']),
    s('6M series', ['6110M', '6120M', '6130M', '6145M', '6155M', '6175M', '6195M']),
    s('6R series', ['6110R', '6120R', '6130R', '6145R', '6155R', '6175R', '6195R', '6215R', '6R 145', '6R 155', '6R 175', '6R 195', '6R 215', '6R 230', '6R 250']),
    s('7R series', ['7R 230', '7R 250', '7R 270', '7R 290', '7R 310', '7R 330', '7R 350']),
    s('8R series', ['8245R', '8270R', '8295R', '8320R', '8345R', '8370R', '8400R']),
    s('9R series', ['9R 390', '9R 440', '9R 490', '9R 540', '9R 590', '9R 640']),
    s('7030, 8030 and 8000 series (older)', ['7130', '7230', '7330', '7430', '7530', '8130', '8230', '8330', '8430', '8530', '8100', '8200', '8300', '8400', '8110', '8210', '8310', '8410', '8120', '8220', '8320', '8420', '8520']),
    s('4000 to 7000 series (older)', ['4010', '4020', '4230', '4240', '4430', '4440', '4450', '4455', '4555', '4630', '4640', '4650', '4755', '4840', '4850', '4955', '4960', '6030', '6130', '6230', '6330', '7800', '7810', '7820', '7920', '7930']),
    s('Combines', ['S660', 'S670', 'S680', 'S690', 'S760', 'S770', 'S780', 'S790', 'X9 1000', 'X9 1100', 'T550', 'T560', 'T660', 'T670', '9500', '9600', '9650', '9660', '9670', '9750', '9760', '9770', '9860', '9870']),
    s('Gator utility vehicles', ['HPX615E', 'XUV560', 'XUV590', 'XUV835', 'XUV865'])
  ]),
  brand('Kubota', GROUPS[0], [
    s('BX series', ['BX1880', 'BX2380', 'BX2680', 'BX23S']),
    s('B series', ['B2301', 'B2401', 'B2601', 'B3350']),
    s('LX series', ['LX2610', 'LX3310', 'LX3510', 'LX4010']),
    s('Standard L series', ['L2501', 'L2502', 'L3301', 'L3302', 'L3901', 'L3902', 'L4701', 'L4802']),
    s('Grand L series', ['L3560', 'L4060', 'L5060', 'L6060']),
    s('MX series', ['MX4800', 'MX5200', 'MX5400', 'MX5800', 'MX6000']),
    s('M60 series', ['M5660SU', 'M6060', 'M7060']),
    s('M4, M5, M6, M7 and M8 series', ['M4-071', 'M5-091', 'M5-111', 'M6-101', 'M6-111', 'M6-131', 'M6-141', 'M7-131', 'M7-151', 'M7-171', 'M8-181', 'M8-201']),
    s('M series (older)', ['M4900', 'M5040', 'M5700', 'M6040', 'M7040', 'M8540', 'M9540', 'M9960']),
    s('RTV utility vehicles', ['RTV-X900', 'RTV-X1100C', 'RTV-X1140', 'RTV-XG850'])
  ]),
  brand('Case IH', GROUPS[0], [
    s('Farmall utility', ['Farmall 50A', '55A', '65A', '75A', '90A', 'Farmall 100A', 'Farmall 110A', 'Farmall 120A', 'Farmall 130A', 'Farmall 120C']),
    s('Maxxum', ['Maxxum 115', 'Maxxum 125', 'Maxxum 135', 'Maxxum 145']),
    s('Puma', ['Puma 130', 'Puma 150', 'Puma 165', 'Puma 185', 'Puma 200', 'Puma 220', 'Puma 240']),
    s('Optum', ['Optum 250', 'Optum 270', 'Optum 300']),
    s('Magnum', ['Magnum 220', 'Magnum 250', 'Magnum 280', 'Magnum 310', 'Magnum 340', 'Magnum 380', 'Magnum 400']),
    s('Magnum (older)', ['MX200', 'MX220', 'MX240', 'MX255', 'MX270', 'MX285', 'MX305', 'MX310', 'MX335', '7120', '7130', '7140', '7210', '7220', '7230', '7240', '7250']),
    s('Steiger and Quadtrac', ['Steiger 370', 'Steiger 420', 'Steiger 470', 'Steiger 500', 'Steiger 540', 'Steiger 580', 'Steiger 620', '9250', '9270', '9280', '9310', '9330', '9350', '9370', '9380', '9390']),
    s('Axial-Flow combines', ['5130', '6130', '7130', '8230', '9230', '5140', '6140', '7140', '8240', '9240', '5150', '6150', '7150', '8250', '9250', '6160', '7160', '7260', '8260', '9260', '2144', '2166', '2188', '2344', '2366', '2377', '2388', '2399', '7010', '8010', '9010'])
  ]),
  brand('New Holland', GROUPS[0], [
    s('Workmaster compact', ['Workmaster 25S', 'Workmaster 35C', 'Workmaster 40C', 'Workmaster 45C', 'Workmaster 50C', 'Workmaster 55C']),
    s('Boomer compact', ['Boomer 24', 'Boomer 30', 'Boomer 33', 'Boomer 35', 'Boomer 37', 'Boomer 40', 'Boomer 45', 'Boomer 47', 'Boomer 50', 'Boomer 54', 'Boomer 55']),
    s('Workmaster and PowerStar utility', ['Workmaster 60', 'Workmaster 70', 'Workmaster 75', 'Workmaster 95', 'Workmaster 105', 'Workmaster 120', 'PowerStar 75', 'PowerStar 90', 'PowerStar 100', 'PowerStar 110', 'PowerStar 120']),
    s('T4 and T5', ['T4.75', 'T4.85', 'T4.95', 'T4.105', 'T4.110', 'T5.100', 'T5.110', 'T5.120', 'T5.130', 'T5.140']),
    s('T6, T7, T8 and T9', ['T6.145', 'T6.155', 'T6.165', 'T6.175', 'T6.180', 'T7.210', 'T7.230', 'T7.260', 'T7.270', 'T7.290', 'T7.315', 'T8.320', 'T8.350', 'T8.380', 'T8.410', 'T8.435', 'T9.450', 'T9.505', 'T9.565', 'T9.615', 'T9.700']),
    s('TS and TM (older)', ['TS6.110', 'TS6.120', 'TS6.125', 'TS6.130', 'TS6.140', 'TM120', 'TM130', 'TM140', 'TM150', 'TM155', 'TM175', 'TM190', 'TN75', 'TN85', 'TN95']),
    s('Ford New Holland (older)', ['5610S', '6610S', '7610S', '7710', '7740', '7810', '7840', '8160', '8260', '8360', '8560', '8670', '8770', '8870', '8970']),
    s('Combines', ['CR5.85', 'CR6.80', 'CR7.90', 'CR8.90', 'CR9.90', 'CR10.90', 'CR 8070', 'CR 8080', 'CR 8090', 'CR 9060', 'CR 9070', 'CR 9080', 'CR 9090', 'CX 8070', 'CX 8080', 'CX 8090', 'TR 99', 'TX 66'])
  ]),
  brand('Massey Ferguson', GROUPS[0], [
    s('1800 to 4800 series', ['GC1723E', 'GC1725M', '1840E', '1845M', '2850E', '2860E', '4707', '4709', '4710', '4712', '4800']),
    s('5M, 5700 and 6700', ['5M.100', 'MF 5709', 'MF 5710', 'MF 5712', 'MF 5713', 'MF 5714', 'MF 6713', 'MF 6714', 'MF 6715', 'MF 6716', 'MF 6718', 'MF 6724']),
    s('7700 and 8700', ['MF 7714', 'MF 7715', 'MF 7716', 'MF 7718', 'MF 7719', 'MF 7720', 'MF 7722', 'MF 7724', 'MF 7726', 'MF 8727', 'MF 8730', 'MF 8732', 'MF 8735', 'MF 8737']),
    s('Classic (older)', ['MF 135', 'MF 165', 'MF 175', 'MF 235', 'MF 240', 'MF 245', 'MF 250', 'MF 265', 'MF 275', 'MF 285', 'MF 290', 'MF 298', 'MF 390', 'MF 399', 'MF 1105', 'MF 1155', 'MF 2745', 'MF 8650'])
  ]),
  brand('Mahindra', GROUPS[0], [
    s('Models', ['1626', '1635', '2538', '2638', '4025', '4540', '5555', '6075', '7095', '9125'])
  ]),

  brand('AGCO (Allis-Chalmers, White, Gleaner combines)', GROUPS[1], [
    s('AGCO tractors', ['DT180A', 'DT200A', 'DT225A', 'DT250A', 'RT120A', 'RT130A', 'RT140A']),
    s('Allis-Chalmers (older)', ['WD', 'WD45', 'D17', 'D19', 'D21', '170', '175', '185', '190', '200', '7000', '7010', '7020', '7030', '7040', '7045', '7060', '7080', '8010', '8030', '8050', '8070']),
    s('White and Oliver (older)', ['2-60', '2-70', '2-85', '2-105', '2-110', '2-135', '2-155', '4-150', '4-175', '4-180', '4-210', '4-225']),
    s('Gleaner combines', ['R62', 'R65', 'R66', 'R72', 'R75', 'R76', 'S67', 'S68', 'S77', 'S78', 'S88', 'S98'])
  ]),
  brand('Branson', GROUPS[1], [s('Models', ['2515H', '3015', '3520', '4720', '4815C', '5020', '5520', '6530'])]),
  brand('Challenger', GROUPS[1], [
    s('MT500E', ['MT525E', 'MT535E', 'MT545E', 'MT555E', 'MT565E']),
    s('MT600E', ['MT645E', 'MT655E', 'MT665E', 'MT675E']),
    s('MT700E', ['MT755E', 'MT765E', 'MT775E']),
    s('MT800E', ['MT845E', 'MT855E', 'MT865E', 'MT875E']),
    s('MT900 and larger', ['MT945E', 'MT955E', 'MT965E', 'MT975E'])
  ]),
  brand('Claas', GROUPS[1], [
    s('Lexion combines', ['Lexion 5400', 'Lexion 5500', 'Lexion 6600', 'Lexion 6700', 'Lexion 7400', 'Lexion 7500', 'Lexion 7600', 'Lexion 7700', 'Lexion 8600', 'Lexion 8700']),
    s('Jaguar forage harvesters', ['Jaguar 870', 'Jaguar 880', 'Jaguar 890', 'Jaguar 940', 'Jaguar 950', 'Jaguar 960', 'Jaguar 970', 'Jaguar 980'])
  ]),
  brand('Fendt', GROUPS[1], [s('Vario', ['300 Vario', '500 Vario', '600 Vario', '700 Vario', '800 Vario', '900 Vario', '1000 Vario'])]),
  brand('Ford (older tractors)', GROUPS[1], [
    s('Early', ['9N', '2N', '8N', 'NAA', '600', '601', '640', '700', '701', '800', '801', '900', '901']),
    s('Ford 2000 to 9000', ['2000', '3000', '4000', '5000', '6600', '7000', '7600', '8000', '8600', '9600', 'TW-10', 'TW-20', 'TW-30', 'TW-35'])
  ]),
  brand('International Harvester / Farmall (older)', GROUPS[1], [
    s('Farmall classic', ['Farmall A', 'Farmall B', 'Farmall C', 'Farmall H', 'Farmall M', 'Super M', '140', '200', '230', '240', '300', '350', '400', '450', '460', '560']),
    s('Late 1960s to 1980s', ['706', '756', '806', '826', '856', '966', '1066', '1086', '1206', '1256', '1466', '1468', '1566', '1568', '3288', '3488', '3588', '3688', '3788', '5088', '5288', '5488', '5688', '6388', '6588', '6788', '786', '886', '986', '1086', '1486', '1586', 'Hydro 70', 'Hydro 100'])
  ]),
  brand('Kioti', GROUPS[1], [s('Models', ['CK2610', 'CK3510', 'CK4010', 'DK4710', 'DK5510', 'NX4510', 'NX5510', 'NX6010', 'RX6620', 'RX7320'])]),
  brand('LS Tractor', GROUPS[1], [s('Models', ['MT125', 'MT225', 'MT240', 'MT342', 'MT345', 'MT350E'])]),
  brand('TYM', GROUPS[1], [s('Models', ['T254', 'T264', 'T394', 'T474', 'T574', 'T654'])]),
  brand('Versatile', GROUPS[1], [s('4WD and DeltaTrack', ['280', '310', '340', '375', '420', '460', '535', '550', '575', '620', '620DT'])]),
  brand('Yanmar', GROUPS[1], [s('Models', ['SA221', 'SA324', 'SA425', 'YT235', 'YT347', 'YT359'])]),

  brand('Chevrolet', GROUPS[2], [
    s('Pickups', ['Silverado 1500', 'Silverado 2500HD', 'Silverado 3500HD', 'C10', 'K10', 'C20', 'K20', 'C30', 'K30']),
    s('Medium duty', ['Silverado 4500HD', 'Silverado 5500HD', 'Silverado 6500HD', 'C50', 'C60', 'C65', 'C70', 'C6500', 'Kodiak'])
  ]),
  brand('Dodge / Ram', GROUPS[2], [
    s('Pickups', ['Ram 1500', 'Ram 2500', 'Ram 3500', 'D100', 'D200', 'D250', 'D300', 'W250', 'W350']),
    s('Medium duty', ['Ram 4500', 'Ram 5500'])
  ]),
  brand('Ford', GROUPS[2], [
    s('Pickups', ['F-150', 'F-250', 'F-350', 'F-450', 'F-550']),
    s('Medium and heavy', ['F-600', 'F-650', 'F-700', 'F-750', 'F-800', 'LN8000', 'L8000', 'LT9000', 'L9000'])
  ]),
  brand('Freightliner', GROUPS[2], [s('Models', ['Cascadia', 'Columbia', 'Classic XL', 'Coronado', 'FLD120', 'FL60', 'FL70', 'FL80', 'FL106', 'M2 106', 'M2 112', '114SD', '122SD'])]),
  brand('GMC', GROUPS[2], [
    s('Pickups', ['Sierra 1500', 'Sierra 2500HD', 'Sierra 3500HD']),
    s('Medium and heavy', ['TopKick C4500', 'TopKick C5500', 'TopKick C6500', 'TopKick C7500', 'TopKick C8500', 'Brigadier', 'General'])
  ]),
  brand('International (Navistar)', GROUPS[2], [
    s('Semis and heavy', ['9200', '9200i', '9400', '9400i', '9900i', '9100', '9300', 'LT', 'LoneStar', 'Paystar 5000', '5900i', '7500', '7600', '8600', 'Transtar', 'ProStar']),
    s('Medium duty', ['4300', '4700', '4900', '7300', '7400', 'MV', 'CV', 'HV', 'HX']),
    s('Older IH trucks', ['Loadstar', 'F1954', 'F2375', 'S1600', 'S1700', 'S1900', 'S2200', 'S2500', 'S2600', '1600', '1700', '1800', '2000', '2500', 'Eagle'])
  ]),
  brand('Isuzu', GROUPS[2], [s('Models', ['NPR', 'NPR-HD', 'NQR', 'NRR', 'FTR', 'FVR'])]),
  brand('Kenworth', GROUPS[2], [s('Models', ['T170', 'T270', 'T370', 'T440', 'T470', 'T600', 'T660', 'T680', 'T700', 'T800', 'T880', 'W900', 'W900L', 'T2000', 'K100'])]),
  brand('Mack', GROUPS[2], [s('Models', ['R686ST', 'RD690', 'CH613', 'CH612', 'Granite', 'Anthem', 'Pinnacle', 'Vision', 'LR', 'MD', 'MR688', 'DM600'])]),
  brand('Peterbilt', GROUPS[2], [s('Models', ['320', '330', '337', '340', '348', '357', '365', '367', '379', '389', '520', '567', '579'])]),
  brand('Sterling', GROUPS[2], [s('Models', ['Acterra', 'A9500', 'AT9500', 'L9500', 'LT9500'])]),
  brand('Volvo', GROUPS[2], [s('Models', ['VNL', 'VNM', 'VNR', 'VHD', 'VT'])]),
  brand('Western Star', GROUPS[2], [s('Models', ['4700', '4800', '4900', '5700', '49X', '47X', '57X'])]),

  brand('Apache Sprayers', GROUPS[3], [s('Self-propelled sprayers', ['AS720', 'AS730', 'AS1020', 'AS1030', 'AS1240', 'AS1250'])]),
  brand('Bobcat', GROUPS[3], [
    s('Skid steers', ['S450', 'S510', 'S530', 'S550', 'S570', 'S590', 'S595', 'S630', 'S650', 'S740', 'S770', 'S850']),
    s('Track loaders', ['T450', 'T550', 'T590', 'T595', 'T630', 'T650', 'T740', 'T770', 'T870']),
    s('Utility vehicles', ['Toolcat 5600', 'Toolcat 5610'])
  ]),
  brand('Caterpillar', GROUPS[3], [s('Skid steers and loaders', ['226D3', '236D3', '246D3', '262D3', '272D3', '216B', '226B', '232B', '236B', '246B', '248B', '252B', '262B'])]),
  brand('Hagie', GROUPS[3], [s('Self-propelled sprayers', ['DTS10', 'DTS12', 'STS10', 'STS12', 'STS14', 'STS16'])]),
  brand('RoGator / TerraGator (AGCO)', GROUPS[3], [s('Models', ['RoGator 600', 'RoGator 900', 'RoGator 1100', 'RoGator 1300', 'TerraGator 8400', 'TerraGator 9203'])])
]

export const OTHER = 'Other / not listed'
export const brandNames = () => EQUIPMENT.map(b => b.brand)
export const findBrand = name => EQUIPMENT.find(b => b.brand === name)
export const modelsFlat = name => Object.values(findBrand(name)?.series || {}).flat()

// Turns the picker's answers into one readable line, like "1978 John Deere 4440".
export function equipmentLabel(v) {
  const brand = v.brand === OTHER ? v.brandOther : v.brand
  const model = v.model === OTHER ? v.modelOther : v.model
  return [v.year, brand, model].filter(Boolean).join(' ').trim()
}

// Rebuilds picker answers from a saved machine (make, model, year).
export function fromSaved(x) {
  const known = findBrand(x.make)
  const hasModel = known && modelsFlat(x.make).includes(x.model)
  return {
    brand: known ? x.make : x.make ? OTHER : '',
    brandOther: known ? '' : x.make || '',
    model: hasModel ? x.model : x.model ? OTHER : '',
    modelOther: hasModel ? '' : x.model || '',
    year: x.year ? String(x.year) : ''
  }
}
export const emptyEquipment = { brand: '', brandOther: '', model: '', modelOther: '', year: '' }
