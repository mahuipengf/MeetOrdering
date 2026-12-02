/**
 * Notes: 业务基类 
 * Date: 2021-03-15 04:00:00 
 */

const dbUtil = require('../../../framework/database/db_util.js');
const util = require('../../../framework/utils/util.js');
const AdminModel = require('../../../framework/platform/model/admin_model.js');
const NewsModel = require('../model/news_model.js');
const SheetModel = require('../model/sheet_model.js');
const SheetDataModel = require('../model/sheet_data_model.js');
const BaseService = require('../../../framework/platform/service/base_service.js');

class BaseProjectService extends BaseService {
	getProjectId() {
		return util.getProjectId();
	}

	async initSetup() {
		let F = (c) => 'bx_' + c;
		const INSTALL_CL = 'setup_feehouse';
		const COLLECTIONS = ['setup', 'admin', 'log', 'news', 'fav', 'user', 'pay', 'sheet', 'sheet_data'];
		const CONST_PIC = '/images/cover.gif';

		const NEWS_CATE = '1=最新通知,2=缴费须知';

		// 初始化公告内容（title/desc/content/pic，按NEWS_CATE顺序对应）
		const NEWS_CATE_CONTENTS = [
			{
				title: '2026年缴费通知',
				desc: '各位业主/住户：2026年度垃圾清理费用缴纳工作已开始，请及时登录本小程序完成缴费，避免逾期影响正常服务。',
				content: [
					{ type: 'img', val: '/images/maple_autumn.jpg' },
					{ type: 'text', val: '尊敬的各位业主、住户：\n\n您好！为保障小区环境卫生服务的正常开展，现将2026年度垃圾清理费缴纳事项通知如下：' },
					{ type: 'text', val: '一、缴费项目：2026年度垃圾清理费\n\n二、缴费标准：按户收取，每户全年120元（如有调整以物业公示为准）\n\n三、缴费时间：即日起至2026年12月31日' },
					{ type: 'text', val: '四、缴费方式：打开本小程序，进入「我的账单」选择对应账单，线上直接完成缴费，支持微信支付。' },
					{ type: 'text', val: '五、温馨提示：\n1. 请在规定时间内完成缴费，逾期未缴将影响年度服务安排；\n2. 缴费成功后可在「缴费记录」中查询电子凭证；\n3. 如对费用有疑问，请联系物业服务中心，电话：详见小区公告栏。' },
					{ type: 'text', val: '感谢您的理解与支持，祝您生活愉快！\n\n—— 金域名邸物业服务中心' }
				],
				pic: '/images/maple_autumn.jpg'
			},
			{
				title: '缴费须知',
				desc: '小区物业费用线上缴纳操作指引与常见问题说明，请仔细阅读。',
				content: [
					{ type: 'text', val: '一、登录本小程序后，在首页点击「我的账单」即可查看本期应缴账单明细。\n\n二、核对账单中的房号、金额等信息无误后，点击「立即缴费」通过微信支付完成缴纳。\n\n三、缴费成功后，可在「缴费记录」中查询历史缴费明细与电子凭证。\n\n四、如账单信息有误或未查询到应缴账单，请联系物业工作人员核实修正后再次缴纳。\n\n五、线上缴费全天候开放，无需到物业现场排队，方便快捷。' }
				],
				pic: CONST_PIC
			}
		];

		// 数据升级：已安装环境中若存在旧占位公告（XX标题1），自动替换为新公告内容
		if (await dbUtil.isExistCollection(F('news'))) {
			for (let n = 0; n < NEWS_CATE_CONTENTS.length; n++) {
				let cateId = String(n + 1);
				let oldTitle = NEWS_CATE.split(',')[n].split('=')[1] + '标题1';

				let oldNews = await NewsModel.getOne({ NEWS_CATE_ID: cateId, NEWS_TITLE: oldTitle });
				if (oldNews) {
					let upData = {
						NEWS_TITLE: NEWS_CATE_CONTENTS[n].title,
						NEWS_DESC: NEWS_CATE_CONTENTS[n].desc,
						NEWS_CONTENT: NEWS_CATE_CONTENTS[n].content,
						NEWS_PIC: [NEWS_CATE_CONTENTS[n].pic]
					};
					await NewsModel.edit({ NEWS_CATE_ID: cateId, NEWS_TITLE: oldTitle }, upData);
				}
			}
		}

		// 数据升级：补建2026年度垃圾清理费公共待缴费账单（已安装环境）
		if (await dbUtil.isExistCollection(F('sheet')) && await dbUtil.isExistCollection(F('sheet_data'))) {
			await this._init2026SheetData();
		}

		if (await dbUtil.isExistCollection(F(INSTALL_CL))) {
			return;
		}

		console.log('### initSetup...');

		let arr = COLLECTIONS;
		for (let k = 0; k < arr.length; k++) {
			if (!await dbUtil.isExistCollection(F(arr[k]))) {
				await dbUtil.createCollection(F(arr[k]));
			}
		}

		if (await dbUtil.isExistCollection(F('admin'))) {
			let adminCnt = await AdminModel.count({});
			if (adminCnt == 0) {
				let data = {};
				data.ADMIN_NAME = 'admin';
				data.ADMIN_PASSWORD = 'e10adc3949ba59abbe56e057f20f883e';
				data.ADMIN_DESC = '超管';
				data.ADMIN_TYPE = 1;
				await AdminModel.insert(data);
			}
		}

		if (await dbUtil.isExistCollection(F('sheet'))) {
			let sheetCnt = await SheetModel.count({});
			if (sheetCnt == 0) {
				let data = {};
				data.SHEET_TITLE = '2026年4月物业账单';
				data.SHEET_CATE_ID = '1';
				data.SHEET_OBJ = {
					start: '2026.04.01', end: '2026.04.30',
					fields: [
						{ mark: 'name', title: '姓名', detail: [], edit: false, pic: '', val: '' },
						{ mark: 'mobile', title: '手机', detail: [], edit: false, pic: '', val: '' },
						{ mark: 'money', title: '金额', detail: [], edit: false, pic: '', val: '' },
						{ mark: 'x1', title: '房号', detail: [], edit: true, pic: '', val: '' },
						{ mark: 'x2', title: '房租', detail: [], edit: true, pic: '', val: '' },
						{ mark: 'x3', title: '物业费', detail: [], edit: true, pic: '', val: '' },
						{ mark: 'x4', title: '水电费', detail: [], edit: true, pic: '', val: '' },
					]
				};
				await SheetModel.insert(data);
			}

			// 初始化2026年度垃圾清理费待缴费账单
			await this._init2026SheetData();
		}


		if (await dbUtil.isExistCollection(F('news'))) {
			let newsCnt = await NewsModel.count({});
			if (newsCnt == 0) {
				let newsArr = NEWS_CATE.split(',');
				for (let j in newsArr) {
					let title = newsArr[j].split('=')[1];
					let cateId = newsArr[j].split('=')[0];

					// 优先使用NEWS_CATE_CONTENTS中定义的内容
					let content = NEWS_CATE_CONTENTS[j] || {};

					let data = {};
					data.NEWS_TITLE = content.title || (title + '标题12');
					data.NEWS_DESC = content.desc || (title + '简介12');
					data.NEWS_CATE_ID = cateId;
					data.NEWS_CATE_NAME = title;
					data.NEWS_CONTENT = content.content || [{ type: 'text', val: title + '内容1' }];
					data.NEWS_PIC = [content.pic || CONST_PIC];

					await NewsModel.insert(data);
				}
			}
		}

		if (!await dbUtil.isExistCollection(F(INSTALL_CL))) {
			await dbUtil.createCollection(F(INSTALL_CL));
		}
	}

	// 2026年度垃圾清理费公共待缴费账单（姓名手机为空 => 所有注册用户可见可缴）
	async _init2026SheetData() {
		let sheet = await SheetModel.getOne({ SHEET_TITLE: '2026年度垃圾清理费' });
		if (sheet) return;

		let data = {};
		data.SHEET_TITLE = '2026年度垃圾清理费';
		data.SHEET_CATE_ID = '1';
		data.SHEET_STATUS = SheetModel.STATUS.COMM;
		data.SHEET_OBJ = {
			start: '2026.01.01',
			end: '2026.12.31',
			desc: '2026年度垃圾清理费缴纳账单，请及时缴费',
			fields: [
				{ mark: 'name', title: '姓名', detail: [], edit: false, pic: '', val: '' },
				{ mark: 'x1', title: '房号', detail: [], edit: true, pic: '', val: '' },
				{ mark: 'x2', title: '缴费项目', detail: [], edit: false, pic: '', val: '垃圾清理费' }
			]
		};
		let sheetId = await SheetModel.insert(data);

		let sheetData = {};
		sheetData.SHEET_DATA_SHEET_ID = sheetId;
		sheetData.SHEET_DATA_SHEET_TITLE = '2026年度垃圾清理费';
		sheetData.SHEET_DATA_PAY_STATUS = 0; // 待缴费
		sheetData.SHEET_DATA_NAME = '';
		sheetData.SHEET_DATA_MOBILE = '';
		sheetData.SHEET_DATA_FEE = 12000; // 分（120元）
		sheetData.SHEET_DATA_FORMS = [
			{ title: '房号', val: '' },
			{ title: '缴费项目', val: '2026年度垃圾清理费' }
		];
		sheetData.SHEET_DATA_OBJ = {};
		await SheetDataModel.insert(sheetData);
	}

}

module.exports = BaseProjectService;