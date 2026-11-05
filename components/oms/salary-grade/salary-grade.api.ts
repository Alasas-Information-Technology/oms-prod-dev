import api from "@/lib/api/axios";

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

/* =========================================================
   DEPLOYMENT MODEL

   Backend technical name remains Deployment Model.
   Frontend displays Mode of Outsource.
   ========================================================= */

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

export interface CreateDeploymentModelDto {
  deploymentCode: string;
  deploymentName: string;
  workSettings?: string;
  isActive?: boolean;
}

export interface UpdateDeploymentModelDto {
  deploymentCode?: string;
  deploymentName?: string;
  workSettings?: string;
  isActive?: boolean;
}

/* =========================================================
   CATEGORY
   ========================================================= */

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

/* =========================================================
   DESIGNATION
   ========================================================= */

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

/* =========================================================
   GRADE
   ========================================================= */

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

/* =========================================================
   CONFIGURATION
   ========================================================= */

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
  isActive?: boolean;
}

export interface UpdateSalaryGradeConfigurationDto {
  deploymentId?: string;
  categoryId?: string;
  designationId?: string;
  gradeId?: string;
  isActive?: boolean;
}

/* =========================================================
   MODE OF OUTSOURCE / DEPLOYMENT MODEL API
   ========================================================= */

export const deploymentModelsApi = {
  getAll: async (): Promise<
    DeploymentModelDto[]
  > => {
    const response =
      await api.get<
        DeploymentModelDto[]
      >(
        "/salary-grade/deployment-models",
      );

    return response.data;
  },

  getById: async (
    deploymentId:
      string,
  ): Promise<
    DeploymentModelDto
  > => {
    const response =
      await api.get<
        DeploymentModelDto
      >(
        `/salary-grade/deployment-models/${deploymentId}`,
      );

    return response.data;
  },

  create: async (
    dto:
      CreateDeploymentModelDto,
  ): Promise<
    DeploymentModelDto
  > => {
    const response =
      await api.post<
        DeploymentModelDto
      >(
        "/salary-grade/deployment-models",
        dto,
      );

    return response.data;
  },

  update: async (
    deploymentId:
      string,

    dto:
      UpdateDeploymentModelDto,
  ): Promise<
    DeploymentModelDto
  > => {
    const response =
      await api.patch<
        DeploymentModelDto
      >(
        `/salary-grade/deployment-models/${deploymentId}`,
        dto,
      );

    return response.data;
  },
};

/* =========================================================
   CATEGORY API
   ========================================================= */

export const categoriesApi = {
  getAll: async (
    query?:
      SalaryGradeListQuery,
  ): Promise<
    PaginatedResponse<CategoryDto>
  > => {
    const response =
      await api.get<
        PaginatedResponse<CategoryDto>
      >(
        "/salary-grade/categories",
        {
          params:
            query,
        },
      );

    return response.data;
  },

  getById: async (
    categoryId:
      string,
  ): Promise<
    CategoryDto
  > => {
    const response =
      await api.get<
        CategoryDto
      >(
        `/salary-grade/categories/${categoryId}`,
      );

    return response.data;
  },

  create: async (
    dto:
      CreateCategoryDto,
  ): Promise<
    CategoryDto
  > => {
    const response =
      await api.post<
        CategoryDto
      >(
        "/salary-grade/categories",
        dto,
      );

    return response.data;
  },

  update: async (
    categoryId:
      string,

    dto:
      UpdateCategoryDto,
  ): Promise<
    CategoryDto
  > => {
    const response =
      await api.patch<
        CategoryDto
      >(
        `/salary-grade/categories/${categoryId}`,
        dto,
      );

    return response.data;
  },

  remove: async (
    categoryId:
      string,
  ): Promise<void> => {
    await api.delete(
      `/salary-grade/categories/${categoryId}`,
    );
  },
};

/* =========================================================
   DESIGNATION API
   ========================================================= */

export const designationsApi = {
  getAll: async (
    query?:
      SalaryGradeListQuery,
  ): Promise<
    PaginatedResponse<DesignationDto>
  > => {
    const response =
      await api.get<
        PaginatedResponse<DesignationDto>
      >(
        "/salary-grade/designations",
        {
          params:
            query,
        },
      );

    return response.data;
  },

  getById: async (
    designationId:
      string,
  ): Promise<
    DesignationDto
  > => {
    const response =
      await api.get<
        DesignationDto
      >(
        `/salary-grade/designations/${designationId}`,
      );

    return response.data;
  },

  create: async (
    dto:
      CreateDesignationDto,
  ): Promise<
    DesignationDto
  > => {
    const response =
      await api.post<
        DesignationDto
      >(
        "/salary-grade/designations",
        dto,
      );

    return response.data;
  },

  update: async (
    designationId:
      string,

    dto:
      UpdateDesignationDto,
  ): Promise<
    DesignationDto
  > => {
    const response =
      await api.patch<
        DesignationDto
      >(
        `/salary-grade/designations/${designationId}`,
        dto,
      );

    return response.data;
  },

  remove: async (
    designationId:
      string,
  ): Promise<void> => {
    await api.delete(
      `/salary-grade/designations/${designationId}`,
    );
  },
};

/* =========================================================
   GRADE API
   ========================================================= */

export const gradesApi = {
  getAll: async (
    query?:
      SalaryGradeListQuery,
  ): Promise<
    PaginatedResponse<GradeDto>
  > => {
    const response =
      await api.get<
        PaginatedResponse<GradeDto>
      >(
        "/salary-grade/grades",
        {
          params:
            query,
        },
      );

    return response.data;
  },

  getById: async (
    gradeId:
      string,
  ): Promise<
    GradeDto
  > => {
    const response =
      await api.get<
        GradeDto
      >(
        `/salary-grade/grades/${gradeId}`,
      );

    return response.data;
  },

  create: async (
    dto:
      CreateGradeDto,
  ): Promise<
    GradeDto
  > => {
    const response =
      await api.post<
        GradeDto
      >(
        "/salary-grade/grades",
        dto,
      );

    return response.data;
  },

  update: async (
    gradeId:
      string,

    dto:
      UpdateGradeDto,
  ): Promise<
    GradeDto
  > => {
    const response =
      await api.patch<
        GradeDto
      >(
        `/salary-grade/grades/${gradeId}`,
        dto,
      );

    return response.data;
  },

  remove: async (
    gradeId:
      string,
  ): Promise<void> => {
    await api.delete(
      `/salary-grade/grades/${gradeId}`,
    );
  },
};

/* =========================================================
   CONFIGURATION API
   ========================================================= */

export const salaryGradeConfigurationsApi =
  {
    getAll: async (
      query?:
        SalaryGradeConfigurationQuery,
    ): Promise<
      SalaryGradeConfigurationsResponse
    > => {
      const response =
        await api.get<
          SalaryGradeConfigurationsResponse
        >(
          "/salary-grade/configurations",
          {
            params:
              query,
          },
        );

      return response.data;
    },

    getById: async (
      salaryGradeId:
        string,
    ): Promise<
      SalaryGradeConfigurationDto
    > => {
      const response =
        await api.get<
          SalaryGradeConfigurationDto
        >(
          `/salary-grade/configurations/${salaryGradeId}`,
        );

      return response.data;
    },

    create: async (
      dto:
        CreateSalaryGradeConfigurationDto,
    ): Promise<
      SalaryGradeConfigurationDto
    > => {
      const response =
        await api.post<
          SalaryGradeConfigurationDto
        >(
          "/salary-grade/configurations",
          dto,
        );

      return response.data;
    },

    update: async (
      salaryGradeId:
        string,

      dto:
        UpdateSalaryGradeConfigurationDto,
    ): Promise<
      SalaryGradeConfigurationDto
    > => {
      const response =
        await api.patch<
          SalaryGradeConfigurationDto
        >(
          `/salary-grade/configurations/${salaryGradeId}`,
          dto,
        );

      return response.data;
    },

    remove: async (
      salaryGradeId:
        string,
    ): Promise<void> => {
      await api.delete(
        `/salary-grade/configurations/${salaryGradeId}`,
      );
    },
  };

/* =========================================================
   MAIN
   ========================================================= */

export const salaryGradeApi = {
  deploymentModels:
    deploymentModelsApi,

  categories:
    categoriesApi,

  designations:
    designationsApi,

  grades:
    gradesApi,

  configurations:
    salaryGradeConfigurationsApi,
};