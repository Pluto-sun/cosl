import {cAxios} from '@/api/axios'

export const scoreSheetApi = {
  page: (pageNum, pageSize, data) => cAxios(`/scoreSheet/${pageNum}/${pageSize}`, 'GET', data),
  versions: id => cAxios(`/scoreSheet/${id}/versions`, 'GET'),
  detail: versionId => cAxios(`/scoreSheet/version/${versionId}`, 'GET'),
  insertDraft: data => cAxios('/scoreSheet/draft', 'POST', data),
  updateDraft: data => cAxios('/scoreSheet/draft', 'PUT', data),
  publish: (versionId, data) => cAxios(`/scoreSheet/version/${versionId}/publish`, 'POST', data),
  disable: (versionId, data) => cAxios(`/scoreSheet/version/${versionId}/disable`, 'POST', data),
}

export const reviewRuleApi = {
  page: (pageNum, pageSize, data) => cAxios(`/reviewRule/${pageNum}/${pageSize}`, 'GET', data),
  versions: id => cAxios(`/reviewRule/${id}/versions`, 'GET'),
  detail: versionId => cAxios(`/reviewRule/version/${versionId}`, 'GET'),
  insertDraft: data => cAxios('/reviewRule/draft', 'POST', data),
  updateDraft: data => cAxios('/reviewRule/draft', 'PUT', data),
  publish: (versionId, data) => cAxios(`/reviewRule/version/${versionId}/publish`, 'POST', data),
  disable: (versionId, data) => cAxios(`/reviewRule/version/${versionId}/disable`, 'POST', data),
  trial: (versionId, data) => cAxios(`/reviewRule/version/${versionId}/trial`, 'POST', data),
}

export const reviewRoundApi = {
  launchOptions: data => cAxios('/reviewRound/launchOptions', 'GET', data),
  expertDomains: () => cAxios('/reviewRound/expertDomains', 'GET'),
  experts: data => cAxios('/reviewRound/experts', 'GET', data),
  launch: data => cAxios('/reviewRound/launch', 'POST', data),
  page: (pageNum, pageSize, data) => cAxios(`/reviewRound/${pageNum}/${pageSize}`, 'GET', data),
  detail: (roundId, data) => cAxios(`/reviewRound/${roundId}`, 'GET', data),
  scoringPreview: roundId => cAxios(`/reviewRound/${roundId}/scoringPreview`, 'GET'),
  openScoring: (roundId, data) => cAxios(`/reviewRound/${roundId}/openScoring`, 'POST', data),
  remind: (roundId, data) => cAxios(`/reviewRound/${roundId}/remind`, 'POST', data),
  cancel: (roundId, data) => cAxios(`/reviewRound/${roundId}/cancel`, 'POST', data),
  exportResult: (roundId, data) => cAxios(`/reviewRound/${roundId}/export`, 'GET', data),
  decideCorrection: (correctionId, data) => cAxios(`/reviewCorrection/${correctionId}/decide`, 'POST', data),
}

export const meetingTopicApi = {
  create: data => cAxios('/meetingTopic', 'POST', data),
  update: data => cAxios('/meetingTopic', 'PUT', data),
  detail: topicId => cAxios(`/meetingTopic/${topicId}`, 'GET'),
  addSession: (topicId, data) => cAxios(`/meetingTopic/${topicId}/sessions`, 'POST', data),
  appendPlan: (topicId, data) => cAxios(`/meetingTopic/${topicId}/append`, 'POST', data),
  changeState: (topicId, data) => cAxios(`/meetingTopic/${topicId}/state`, 'POST', data),
}

export const meetingApi = {
  page: (pageNum, pageSize, data) => cAxios(`/meeting/${pageNum}/${pageSize}`, 'GET', data),
  detail: meetingId => cAxios(`/meeting/${meetingId}`, 'GET'),
  insert: data => cAxios('/meeting', 'POST', data),
  update: data => cAxios('/meeting', 'PUT', data),
  saveAttendees: (meetingId, data) => cAxios(`/meeting/${meetingId}/attendees`, 'PUT', data),
  changeState: (meetingId, data) => cAxios(`/meeting/${meetingId}/state`, 'POST', data),
  checkInStatus: meetingId => cAxios(`/meeting/${meetingId}/checkIn/status`, 'GET'),
  openCheckIn: (meetingId, data) => cAxios(`/meeting/${meetingId}/checkIn/open`, 'POST', data),
  remindCheckIn: (meetingId, data) => cAxios(`/meeting/${meetingId}/checkIn/remind`, 'POST', data),
  closeCheckIn: (meetingId, data) => cAxios(`/meeting/${meetingId}/checkIn/close`, 'POST', data),
  notifyExperts: (meetingId, data) => cAxios(`/meeting/${meetingId}/notifyExperts`, 'POST', data),
  importMinutes: (meetingId, data) => cAxios(`/meeting/${meetingId}/minutes/import`, 'POST', data),
  listMinutes: meetingId => cAxios(`/meeting/${meetingId}/minutes`, 'GET'),
  saveContent: (meetingId, data) => cAxios(`/meeting/${meetingId}/content`, 'POST', data),
  generateMinutes: (meetingId, data) => cAxios(`/meeting/${meetingId}/minutes/generate`, 'POST', data),
  confirmMinutes: (meetingId, data) => cAxios(`/meeting/${meetingId}/minutes/confirm`, 'POST', data),
  exportMinutes: (meetingId, minutesId, data) => cAxios(`/meeting/${meetingId}/minutes/${minutesId}/export`, 'GET', data),
}

export const signatureApi = {
  page: (pageNum, pageSize, data) => cAxios(`/signatureTask/${pageNum}/${pageSize}`, 'GET', data),
  detail: scoreFileId => cAxios(`/signatureTask/${scoreFileId}`, 'GET'),
  downloadSignedFile: scoreFileId => cAxios(`/signatureTask/${scoreFileId}/signedFile`, 'GET'),
  queryResult: (attemptId, data) => cAxios(`/signatureAttempt/${attemptId}/queryResult`, 'POST', data),
  retryArchive: (attemptId, data) => cAxios(`/signatureAttempt/${attemptId}/retryArchive`, 'POST', data),
}

export const authRecordApi = {
  page: (pageNum, pageSize, data) => cAxios(`/signatureAuthRecord/${pageNum}/${pageSize}`, 'GET', data),
  detail: id => cAxios(`/signatureAuthRecord/${id}`, 'GET'),
  syncStatus: (id, data) => cAxios(`/signatureAuthRecord/${id}/syncStatus`, 'POST', data),
}

export const meetingCheckInApi = {
  detail: (meetingId, data) => cAxios(`/meetingCheckIn/${meetingId}`, 'GET', data),
  submit: (meetingId, data) => cAxios(`/meetingCheckIn/${meetingId}/submit`, 'POST', data),
}

// M5 轻审批流管理（P14–P17，对齐 openapi-3.0.json 16 个定稿接口）
export const lightApprovalApi = {
  templatePage: (pageNum, pageSize, data) => cAxios(`/lightApproval/template/${pageNum}/${pageSize}`, 'GET', data),
  availableTemplates: data => cAxios('/lightApproval/template/available', 'GET', data),
  templateDetail: (templateId, data) => cAxios(`/lightApproval/template/${templateId}`, 'GET', data),
  createTemplateDraft: data => cAxios('/lightApproval/template/draft', 'POST', data),
  updateTemplateDraft: data => cAxios('/lightApproval/template/draft', 'PUT', data),
  compilePreview: (versionId, data) => cAxios(`/lightApproval/template/version/${versionId}/compilePreview`, 'POST', data),
  publishTemplate: (versionId, data) => cAxios(`/lightApproval/template/version/${versionId}/publish`, 'POST', data),
  toggleTemplateState: (templateId, data) => cAxios(`/lightApproval/template/${templateId}/state`, 'POST', data),
  previewPath: data => cAxios('/lightApproval/instance/previewPath', 'POST', data),
  launchInstance: data => cAxios('/lightApproval/instance', 'POST', data),
  instancePage: (pageNum, pageSize, data) => cAxios(`/lightApproval/instance/${pageNum}/${pageSize}`, 'GET', data),
  instanceDetail: instanceId => cAxios(`/lightApproval/instance/${instanceId}`, 'GET'),
  approveInstance: (instanceId, data) => cAxios(`/lightApproval/instance/${instanceId}/approve`, 'POST', data),
  rejectInstance: (instanceId, data) => cAxios(`/lightApproval/instance/${instanceId}/reject`, 'POST', data),
  withdrawInstance: (instanceId, data) => cAxios(`/lightApproval/instance/${instanceId}/withdraw`, 'POST', data),
  copyDraft: instanceId => cAxios(`/lightApproval/instance/${instanceId}/copyDraft`, 'GET'),
}
