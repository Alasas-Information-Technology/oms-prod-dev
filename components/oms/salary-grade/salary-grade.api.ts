import api from "@/lib/api/axios";

/* ============================================================================
 * Shared Types
 * ========================================================================== */

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SalaryGradeListQuery {
  search?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
}

/* ============================================================================
 * Deployment Model
 * ========================================================================== */

export interface DeploymentModelDto {
  deploymentId: string;
  deploymentCode: string;
  deploymentName: string;
  workSettings: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string;
  createdDate: string;
  modifiedBy: string | null;
  modifiedDate: string | null;
}

/* ============================================================================
 * Category Master
 * ========================================================================== */

export interface CategoryDto {
  categoryId: string;
  categoryCode: string;
  categoryDetails: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string;
  createdDate: string;
  modifiedBy: string | null;
  modifiedDate: string | null;
}

export interface CreateCategoryDto {
  categoryCode: string;
  categoryDetails?: string;
  isActive?: boolean;
}

export interface UpdateCategoryDto {
  categoryCode?: string;
  categoryDetails?: string;
  isActive?: boolean;
}

/* ============================================================================
 * Designation Master
 * ========================================================================== */

export interface DesignationDto {
  designationId: string;
  designationCode: string;
  designationName: string;
  designationSummary: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string;
  createdDate: string;
  modifiedBy: string | null;
  modifiedDate: string | null;
}

export interface CreateDesignationDto {
  designationCode: string;
  designationName: string;
  designationSummary?: string;
  isActive?: boolean;
}

export interface UpdateDesignationDto {
  designationCode?: string;
  designationName?: string;
  designationSummary?: string;
  isActive?: boolean;
}

/* ============================================================================
 * Grade Master
 * ========================================================================== */

export interface GradeDto {
  gradeId: string;
  gradeCode: string;
  gradeDetails: string | null;
  minSalary: number | null;
  maxSalary: number | null;
  isActive: boolean;
  isDelete: boolean;
  createdBy: string;
  createdDate: string;
  modifiedBy: string | null;
  modifiedDate: string | null;
}

export interface CreateGradeDto {
  gradeCode: string;
  gradeDetails?: string;
  minSalary?: number | null;
  maxSalary?: number | null;
  isActive?: boolean;
}

export interface UpdateGradeDto {
  gradeCode?: string;
  gradeDetails?: string;
  minSalary?: number | null;
  maxSalary?: number | null;
  isActive?: boolean;
}

/* ============================================================================
 * Dependency Tier Master
 * ========================================================================== */

export interface DependencyTierDto {
  tierId: string;
  tierCode: string;
  description: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string;
  createdDate: string;
  modifiedBy: string | null;
  modifiedDate: string | null;
}

export interface CreateDependencyTierDto {
  tierCode: string;
  description?: string;
  isActive?: boolean;
}

export interface UpdateDependencyTierDto {
  tierCode?: string;
  description?: string;
  isActive?: boolean;
}

/* ============================================================================
 * Benefit Master
 * ========================================================================== */

export interface BenefitDto {
  benefitId: string;
  benefitName: string;
  benefitDescription: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string;
  createdDate: string;
  modifiedBy: string | null;
  modifiedDate: string | null;
}

export interface CreateBenefitDto {
  benefitName: string;
  benefitDescription?: string;
  isActive?: boolean;
}

export interface UpdateBenefitDto {
  benefitName?: string;
  benefitDescription?: string;
  isActive?: boolean;
}

/* ============================================================================
 * Salary & Grade Configuration
 * ========================================================================== */

export interface SalaryGradeConfigurationDto {
  salaryGradeId: string;

  deploymentId: string;
  deploymentCode: string;
  deploymentName: string;

  categoryId: string;
  categoryCode: string;
  categoryDetails: string | null;

  designationId: string;
  designationCode: string;
  designationName: string;
  designationSummary: string | null;

  gradeId: string;
  gradeCode: string;
  gradeDetails: string | null;
  minSalary: number | null;
  maxSalary: number | null;

  tierId: string;
  tierCode: string;
  tierDescription: string | null;

  benefitId: string;
  benefitName: string;
  benefitDescription: string | null;

  officeSetup: boolean;
  isActive: boolean;
  isDeleted: boolean;

  createdBy: string;
  createdDate: string;
  modifiedBy: string | null;
  modifiedDate: string | null;
}

export interface SalaryGradeCounts {
  total: number;
  active: number;
  inactive: number;
}

export interface SalaryGradeConfigurationsResponse {
  counts: SalaryGradeCounts;
  data: SalaryGradeConfigurationDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SalaryGradeConfigurationQuery {
  deploymentId?: string;
  isActive?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateSalaryGradeConfigurationDto {
  deploymentId: string;
  categoryId: string;
  designationId: string;
  gradeId: string;
  tierId: string;
  benefitId: string;
  officeSetup: boolean;
  isActive?: boolean;
}

export interface UpdateSalaryGradeConfigurationDto {
  deploymentId?: string;
  categoryId?: string;
  designationId?: string;
  gradeId?: string;
  tierId?: string;
  benefitId?: string;
  officeSetup?: boolean;
  isActive?: boolean;
}

/* ============================================================================
 * Deployment Model API
 * ========================================================================== */

export const deploymentModelsApi = {
  getAll: async (): Promise<DeploymentModelDto[]> => {
    const response = await api.get<DeploymentModelDto[]>(
      "/salary-grade/deployment-models",
    );

    return response.data;
  },

  getById: async (
    deploymentId: string,
  ): Promise<DeploymentModelDto> => {
    const response = await api.get<DeploymentModelDto>(
      `/salary-grade/deployment-models/${deploymentId}`,
    );

    return response.data;
  },
};

/* ============================================================================
 * Category API
 * ========================================================================== */

export const categoriesApi = {
  getAll: async (
    query?: SalaryGradeListQuery,
  ): Promise<PaginatedResponse<CategoryDto>> => {
    const response = await api.get<
      PaginatedResponse<CategoryDto>
    >("/salary-grade/categories", {
      params: query,
    });

    return response.data;
  },

  getById: async (
    categoryId: string,
  ): Promise<CategoryDto> => {
    const response = await api.get<CategoryDto>(
      `/salary-grade/categories/${categoryId}`,
    );

    return response.data;
  },

  create: async (
    dto: CreateCategoryDto,
  ): Promise<CategoryDto> => {
    const response = await api.post<CategoryDto>(
      "/salary-grade/categories",
      dto,
    );

    return response.data;
  },

  update: async (
    categoryId: string,
    dto: UpdateCategoryDto,
  ): Promise<CategoryDto> => {
    const response = await api.patch<CategoryDto>(
      `/salary-grade/categories/${categoryId}`,
      dto,
    );

    return response.data;
  },

  remove: async (categoryId: string): Promise<void> => {
    await api.delete(
      `/salary-grade/categories/${categoryId}`,
    );
  },
};

/* ============================================================================
 * Designation API
 * ========================================================================== */

export const designationsApi = {
  getAll: async (
    query?: SalaryGradeListQuery,
  ): Promise<PaginatedResponse<DesignationDto>> => {
    const response = await api.get<
      PaginatedResponse<DesignationDto>
    >("/salary-grade/designations", {
      params: query,
    });

    return response.data;
  },

  getById: async (
    designationId: string,
  ): Promise<DesignationDto> => {
    const response = await api.get<DesignationDto>(
      `/salary-grade/designations/${designationId}`,
    );

    return response.data;
  },

  create: async (
    dto: CreateDesignationDto,
  ): Promise<DesignationDto> => {
    const response = await api.post<DesignationDto>(
      "/salary-grade/designations",
      dto,
    );

    return response.data;
  },

  update: async (
    designationId: string,
    dto: UpdateDesignationDto,
  ): Promise<DesignationDto> => {
    const response = await api.patch<DesignationDto>(
      `/salary-grade/designations/${designationId}`,
      dto,
    );

    return response.data;
  },

  remove: async (
    designationId: string,
  ): Promise<void> => {
    await api.delete(
      `/salary-grade/designations/${designationId}`,
    );
  },
};

/* ============================================================================
 * Grade API
 * ========================================================================== */

export const gradesApi = {
  getAll: async (
    query?: SalaryGradeListQuery,
  ): Promise<PaginatedResponse<GradeDto>> => {
    const response = await api.get<
      PaginatedResponse<GradeDto>
    >("/salary-grade/grades", {
      params: query,
    });

    return response.data;
  },

  getById: async (
    gradeId: string,
  ): Promise<GradeDto> => {
    const response = await api.get<GradeDto>(
      `/salary-grade/grades/${gradeId}`,
    );

    return response.data;
  },

  create: async (
    dto: CreateGradeDto,
  ): Promise<GradeDto> => {
    const response = await api.post<GradeDto>(
      "/salary-grade/grades",
      dto,
    );

    return response.data;
  },

  update: async (
    gradeId: string,
    dto: UpdateGradeDto,
  ): Promise<GradeDto> => {
    const response = await api.patch<GradeDto>(
      `/salary-grade/grades/${gradeId}`,
      dto,
    );

    return response.data;
  },

  remove: async (gradeId: string): Promise<void> => {
    await api.delete(
      `/salary-grade/grades/${gradeId}`,
    );
  },
};

/* ============================================================================
 * Dependency Tier API
 * ========================================================================== */

export const dependencyTiersApi = {
  getAll: async (
    query?: SalaryGradeListQuery,
  ): Promise<PaginatedResponse<DependencyTierDto>> => {
    const response = await api.get<
      PaginatedResponse<DependencyTierDto>
    >("/salary-grade/dependency-tiers", {
      params: query,
    });

    return response.data;
  },

  getById: async (
    tierId: string,
  ): Promise<DependencyTierDto> => {
    const response = await api.get<DependencyTierDto>(
      `/salary-grade/dependency-tiers/${tierId}`,
    );

    return response.data;
  },

  create: async (
    dto: CreateDependencyTierDto,
  ): Promise<DependencyTierDto> => {
    const response = await api.post<DependencyTierDto>(
      "/salary-grade/dependency-tiers",
      dto,
    );

    return response.data;
  },

  update: async (
    tierId: string,
    dto: UpdateDependencyTierDto,
  ): Promise<DependencyTierDto> => {
    const response = await api.patch<DependencyTierDto>(
      `/salary-grade/dependency-tiers/${tierId}`,
      dto,
    );

    return response.data;
  },

  remove: async (tierId: string): Promise<void> => {
    await api.delete(
      `/salary-grade/dependency-tiers/${tierId}`,
    );
  },
};

/* ============================================================================
 * Benefit API
 * ========================================================================== */

export const benefitsApi = {
  getAll: async (
    query?: SalaryGradeListQuery,
  ): Promise<PaginatedResponse<BenefitDto>> => {
    const response = await api.get<
      PaginatedResponse<BenefitDto>
    >("/salary-grade/benefits", {
      params: query,
    });

    return response.data;
  },

  getById: async (
    benefitId: string,
  ): Promise<BenefitDto> => {
    const response = await api.get<BenefitDto>(
      `/salary-grade/benefits/${benefitId}`,
    );

    return response.data;
  },

  create: async (
    dto: CreateBenefitDto,
  ): Promise<BenefitDto> => {
    const response = await api.post<BenefitDto>(
      "/salary-grade/benefits",
      dto,
    );

    return response.data;
  },

  update: async (
    benefitId: string,
    dto: UpdateBenefitDto,
  ): Promise<BenefitDto> => {
    const response = await api.patch<BenefitDto>(
      `/salary-grade/benefits/${benefitId}`,
      dto,
    );

    return response.data;
  },

  remove: async (benefitId: string): Promise<void> => {
    await api.delete(
      `/salary-grade/benefits/${benefitId}`,
    );
  },
};

/* ============================================================================
 * Salary & Grade Configuration API
 * ========================================================================== */

export const salaryGradeConfigurationsApi = {
  getAll: async (
    query?: SalaryGradeConfigurationQuery,
  ): Promise<SalaryGradeConfigurationsResponse> => {
    const response =
      await api.get<SalaryGradeConfigurationsResponse>(
        "/salary-grade/configurations",
        {
          params: query,
        },
      );

    return response.data;
  },

  getById: async (
    salaryGradeId: string,
  ): Promise<SalaryGradeConfigurationDto> => {
    const response =
      await api.get<SalaryGradeConfigurationDto>(
        `/salary-grade/configurations/${salaryGradeId}`,
      );

    return response.data;
  },

  create: async (
    dto: CreateSalaryGradeConfigurationDto,
  ): Promise<SalaryGradeConfigurationDto> => {
    const response =
      await api.post<SalaryGradeConfigurationDto>(
        "/salary-grade/configurations",
        dto,
      );

    return response.data;
  },

  update: async (
    salaryGradeId: string,
    dto: UpdateSalaryGradeConfigurationDto,
  ): Promise<SalaryGradeConfigurationDto> => {
    const response =
      await api.patch<SalaryGradeConfigurationDto>(
        `/salary-grade/configurations/${salaryGradeId}`,
        dto,
      );

    return response.data;
  },

  remove: async (
    salaryGradeId: string,
  ): Promise<void> => {
    await api.delete(
      `/salary-grade/configurations/${salaryGradeId}`,
    );
  },
};

/* ============================================================================
 * Combined Export
 * ========================================================================== */

export const salaryGradeApi = {
  deploymentModels: deploymentModelsApi,
  categories: categoriesApi,
  designations: designationsApi,
  grades: gradesApi,
  dependencyTiers: dependencyTiersApi,
  benefits: benefitsApi,
  configurations: salaryGradeConfigurationsApi,
};