/**
 * Notes: passport模块业务逻辑 
 * Date: 2020-10-14 07:48:00 
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 */

const BaseProjectService = require('./base_project_service.js');
const cloudBase = require('../../../framework/cloud/cloud_base.js');
const UserModel = require('../model/user_model.js');
const dataUtil = require('../../../framework/utils/data_util.js');

class PassportService extends BaseProjectService {

	// 注册
	async register(userId, {
		mobile,
		name,
		password,
		forms,
		userCheck
	}) {
		// 判断是否存在
		let where = {
			USER_MINI_OPENID: userId,
		}
		let cnt = await UserModel.count(where);
		if (cnt > 0) {
			let oldUser = await UserModel.getOne(where);
			// 同账号（姓名+手机一致）重复提交，直接登录
			if (oldUser && oldUser.USER_MOBILE == mobile && oldUser.USER_NAME == name)
				return await this.login(userId);

			// 换手机号注册新账号：解绑当前openid上的旧账号
			await UserModel.edit({ USER_MINI_OPENID: userId, USER_TYPE: 1 }, { USER_MINI_OPENID: '' });
		}

		if (!userCheck) {
			where = {
				USER_MOBILE: mobile
			}
			cnt = await UserModel.count(where);
			if (cnt > 0) this.AppError('该手机已注册');

			// 入库
			let data = {
				USER_TYPE: 1,
				USER_MINI_OPENID: userId,
				USER_MOBILE: mobile,
				USER_NAME: name,
				USER_PASSWORD: password,
				USER_OBJ: dataUtil.dbForms2Obj(forms),
				USER_FORMS: forms,
				USER_REG_TIME: this._timestamp,
			}
			await UserModel.insert(data);

			return await this.login(userId);
		}


		// 是否在校验库里
		where = {
			USER_TYPE: 0,
			USER_NAME: name,
			USER_MOBILE: mobile
		}
		cnt = await UserModel.count(where);
		if (cnt == 0)
			this.AppError('该“姓名与手机”未登记为用户，请修改或者联系管理员~');

		// 入库
			let data = {
				USER_TYPE: 1,
				USER_MINI_OPENID: userId,
				USER_PASSWORD: password,
				USER_OBJ: dataUtil.dbForms2Obj(forms),
				USER_FORMS: forms,
				USER_REG_TIME: this._timestamp
				}
			await UserModel.edit(where, data);

			return await this.login(userId);
		}

	/** 获取手机号码 */
	async getPhone(cloudID) {
		let cloud = cloudBase.getCloud();
		let res = await cloud.getOpenData({
			list: [cloudID], // 假设 event.openData.list 是一个 CloudID 字符串列表
		});
		if (res && res.list && res.list[0] && res.list[0].data) {

			let phone = res.list[0].data.phoneNumber;

			return phone;
		} else
			return '';
	}

	/** 取得我的用户信息 */
	async getMyDetail(userId) {
		let where = {
			USER_MINI_OPENID: userId
		}
		let fields = 'USER_MOBILE,USER_NAME,USER_PASSWORD,USER_FORMS,USER_OBJ,USER_STATUS'
		return await UserModel.getOne(where, fields);
	}

	/** 修改用户资料 */
	async editBase(userId, {
		mobile,
		name,
		password,
		forms,
		userCheck
	}) {
		let user = await UserModel.getOne({ USER_MINI_OPENID: userId });
		if (!user) return;

		// 密码（选填，留空不修改）
		let dataPwd = {};
		if (password) dataPwd.USER_PASSWORD = password;

		if (!userCheck) {
			// 不校验
			let whereMobile = {
				USER_MOBILE: mobile,
				USER_MINI_OPENID: ['<>', userId]
			}
			let cnt = await UserModel.count(whereMobile);
			if (cnt > 0) this.AppError('该手机已注册，请更换');

			let data = Object.assign({
				USER_MOBILE: mobile,
				USER_NAME: name,
				USER_OBJ: dataUtil.dbForms2Obj(forms),
				USER_FORMS: forms,
			}, dataPwd);
			await UserModel.edit({ USER_MINI_OPENID: userId }, data);
			return;

		}

		if (user.USER_MOBILE != mobile || user.USER_NAME != name) { // 手机号码+姓名 出现变更 

			// 是否在校验库里
			let where = {
				USER_TYPE: 0,
				USER_NAME: name,
				USER_MOBILE: mobile
			}
			let cnt = await UserModel.count(where);
			if (cnt == 0)
				this.AppError('该“姓名与手机”未登记为用户，请修改或者联系管理员~');

			// 退出老数据
			let data = {
				USER_TYPE: 0,
				USER_MINI_OPENID: user.USER_MOBILE
			};
			await UserModel.edit(
				{ USER_MINI_OPENID: userId, USER_TYPE: 1 },
				data);

			// 赋予新数据
			data = Object.assign({
				USER_TYPE: 1,
				USER_MINI_OPENID: userId,
				USER_OBJ: dataUtil.dbForms2Obj(forms),
				USER_FORMS: forms,
			}, dataPwd);
			await UserModel.edit(
				{ USER_MINI_OPENID: mobile, USER_TYPE: 0 },
				data);
 
		}
		else {
			// 手机号码+姓名未出现变更
			let data = Object.assign({
				USER_OBJ: dataUtil.dbForms2Obj(forms),
				USER_FORMS: forms,
			}, dataPwd);

			await UserModel.edit(
				{ USER_MINI_OPENID: userId, USER_TYPE: 1 },
				data);
		}



	}

	/** 手机号+密码登录 */
	async loginByPwd(userId, {
		mobile,
		password
	}) {
		let where = {
			USER_MOBILE: mobile,
			USER_PASSWORD: password,
			USER_TYPE: 1
		}
		let user = await UserModel.getOne(where);
		if (!user) this.AppError('手机号或密码不正确');

		if (user.USER_STATUS == UserModel.STATUS.FORBID)
			this.AppError('您的账号已禁用，无法登录');

		// 绑定到当前设备：先解绑当前openid原账号，再把当前账号绑定到该openid
		if (user.USER_MINI_OPENID != userId) {
			await UserModel.edit({ USER_MINI_OPENID: userId, USER_TYPE: 1 }, { USER_MINI_OPENID: '' });
			await UserModel.edit(user._id, { USER_MINI_OPENID: userId });
		}

		return await this.login(userId);
	}

	/** 登录 */
	async login(userId) {

		let where = {
			USER_MINI_OPENID: userId,
			USER_TYPE: 1
		};
		let fields = 'USER_ID,USER_MINI_OPENID,USER_NAME,USER_PIC,USER_STATUS';
		let user = await UserModel.getOne(where, fields);
		let token = {};
		if (user) {

			// 正常用户
			token.id = user.USER_MINI_OPENID;
			token.key = user.USER_ID;
			token.name = user.USER_NAME;
			token.pic = user.USER_PIC;
			token.status = user.USER_STATUS;

			// 异步更新最近更新时间
			let dataUpdate = {
				USER_LOGIN_TIME: this._timestamp
			};
			UserModel.edit(where, dataUpdate);
			UserModel.inc(where, 'USER_LOGIN_CNT', 1);

		} else
			token = null;

		return {
			token
		};
	}



}

module.exports = PassportService;